import { config, getIstDate, getIstMinutesSinceMidnight } from './config.js';
import { checkStorageQuota, pool } from './db.js';
import { loadOrInitState, persistCheckpoint, recordGapIfDetected } from './sessionState.js';
import { backfillIntraday1mCandles } from './upstoxAdapter.js';
import { runFullSessionAnalysis } from './aiEngine.js';
import { finalizeSession } from './eodJob.js';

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

  const nowMs = Date.now();
  await recordGapIfDetected(niftyState, nowMs, 'Worker startup/restart gap');
  await recordGapIfDetected(bankniftyState, nowMs, 'Worker startup/restart gap');
  await backfillIntraday1mCandles(sessionDate, config.niftyKey, 'NIFTY');
  await backfillIntraday1mCandles(sessionDate, config.bankniftyKey, 'BANKNIFTY');
  await checkStorageQuota(sessionDate);

  console.log(`[WORKER] Full-session engine active for ${sessionDate} (Asia/Kolkata).`);

  const checkpointTimer = setInterval(async () => {
    await persistCheckpoint(niftyState, null);
    await persistCheckpoint(bankniftyState, null);
  }, config.checkpointIntervalMs);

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
    clearInterval(checkpointTimer);
    clearInterval(analysisTimer);
    await persistCheckpoint(niftyState, null);
    await persistCheckpoint(bankniftyState, null);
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
