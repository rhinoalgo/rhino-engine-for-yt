import { config, getIstDate, getIstMinutesSinceMidnight } from './config.js';
import { checkStorageQuota, pool } from './db.js';
import { applyTick, loadOrInitState, persistCheckpoint, recordGapIfDetected } from './sessionState.js';
import { backfillIntraday1mCandles, fetchOptionChainAtm6 } from './upstoxAdapter.js';
import { runFullSessionAnalysis } from './aiEngine.js';
import { finalizeSession } from './eodJob.js';

const NIFTY_EXPIRY = process.env.UPSTOX_NIFTY_EXPIRY ?? '';
const BANKNIFTY_EXPIRY = process.env.UPSTOX_BANKNIFTY_EXPIRY ?? '';

async function main(): Promise<void> {
  if (!config.databaseUrl) {
    throw new Error('DATABASE_URL is required');
  }
  if (config.publicBroadcastMode) {
    console.warn('[COMPLIANCE] PUBLIC_BROADCAST_MODE=true requires an exchange-authorized vendor feed.');
  }

  const sessionDate = getIstDate();
  const niftyState = await loadOrInitState(sessionDate, 'NIFTY');
  const bankniftyState = await loadOrInitState(sessionDate, 'BANKNIFTY');

  let niftyLastSpot: number | null = null;
  let bnLastSpot: number | null = null;

  const nowMs = Date.now();
  await recordGapIfDetected(niftyState, nowMs, 'Worker startup/restart gap');
  await recordGapIfDetected(bankniftyState, nowMs, 'Worker startup/restart gap');
  await backfillIntraday1mCandles(sessionDate, config.niftyKey, 'NIFTY');
  await backfillIntraday1mCandles(sessionDate, config.bankniftyKey, 'BANKNIFTY');
  await checkStorageQuota(sessionDate);

  console.log(`[WORKER] Full-session engine active for ${sessionDate} (Asia/Kolkata).`);

  // Poll ATM ±6 option chain every 60s during market hours
  const pollOptions = async () => {
    const mins = getIstMinutesSinceMidnight();
    if (mins < 9 * 60 + 15 || mins > 15 * 60 + 30) return;

    if (NIFTY_EXPIRY) {
      const spot = await fetchOptionChainAtm6(niftyState, config.niftyKey, NIFTY_EXPIRY, 50);
      if (spot !== null) {
        niftyLastSpot = spot;
        applyTick(niftyState, spot, 0, Date.now());
      }
    }
    if (BANKNIFTY_EXPIRY) {
      const spot = await fetchOptionChainAtm6(bankniftyState, config.bankniftyKey, BANKNIFTY_EXPIRY, 100);
      if (spot !== null) {
        bnLastSpot = spot;
        applyTick(bankniftyState, spot, 0, Date.now());
      }
    }
  };

  await pollOptions();
  const optionTimer = setInterval(pollOptions, 60_000);

  // Persist incremental session state every 15s
  const checkpointTimer = setInterval(async () => {
    await persistCheckpoint(niftyState, niftyLastSpot);
    await persistCheckpoint(bankniftyState, bnLastSpot);
  }, config.checkpointIntervalMs);

  // Run full-session AI analysis every 5m & finalize after 15:35 IST
  let eodDone = false;
  const analysisTimer = setInterval(async () => {
    const mins = getIstMinutesSinceMidnight();
    if (mins >= 9 * 60 + 15 && mins <= 15 * 60 + 30) {
      await runFullSessionAnalysis(niftyState);
      await runFullSessionAnalysis(bankniftyState);
    } else if (mins > 15 * 60 + 35 && !eodDone) {
      eodDone = true;
      await finalizeSession(niftyState);
      await finalizeSession(bankniftyState);
      console.log('[WORKER] End-of-day finalization completed.');
    }
  }, config.analysisIntervalMs);

  const shutdown = async () => {
    clearInterval(optionTimer);
    clearInterval(checkpointTimer);
    clearInterval(analysisTimer);
    await persistCheckpoint(niftyState, niftyLastSpot);
    await persistCheckpoint(bankniftyState, bnLastSpot);
    await pool.end();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('[WORKER FATAL]', err);
  process.exit(1);
});
