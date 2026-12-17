import { pool, logQualityIssue } from './db.js';
import { getIstMinutesSinceMidnight } from './config.js';

export interface SwingPoint {
  ts: string;
  price: number;
  type: 'HIGH' | 'LOW';
  timeframe: '1m' | '5m' | '15m';
}

export interface SessionState {
  sessionDate: string;
  underlying: 'NIFTY' | 'BANKNIFTY';
  openPrice: number | null;
  runningHigh: number | null;
  runningLow: number | null;
  openingRangeHigh: number | null;
  openingRangeLow: number | null;
  cumVolume: number;
  cumPV: number;
  sessionVwap: number | null;
  vwapCrossovers: number;
  vwapRejections: number;
  lastSideOfVwap: 'ABOVE' | 'BELOW' | null;
  secsAboveVwap: number;
  secsBelowVwap: number;
  lastTickTs: number | null;
  swings: SwingPoint[];
  supportLevels: number[];
  resistanceLevels: number[];
  oiBaselineByStrike: Record<string, number>;
  ivBaselineByStrike: Record<string, number>;
  trendState: 'OPENING_BUILD' | 'UPTREND' | 'DOWNTREND' | 'CONSOLIDATION' | 'REVERSAL';
  missingIntervals: Array<{ start: string; end: string; reason: string }>;
  lastAiSummary: string | null;
}

export function createEmptyState(sessionDate: string, underlying: 'NIFTY' | 'BANKNIFTY'): SessionState {
  return {
    sessionDate,
    underlying,
    openPrice: null,
    runningHigh: null,
    runningLow: null,
    openingRangeHigh: null,
    openingRangeLow: null,
    cumVolume: 0,
    cumPV: 0,
    sessionVwap: null,
    vwapCrossovers: 0,
    vwapRejections: 0,
    lastSideOfVwap: null,
    secsAboveVwap: 0,
    secsBelowVwap: 0,
    lastTickTs: null,
    swings: [],
    supportLevels: [],
    resistanceLevels: [],
    oiBaselineByStrike: {},
    ivBaselineByStrike: {},
    trendState: 'OPENING_BUILD',
    missingIntervals: [],
    lastAiSummary: null,
  };
}

export async function loadOrInitState(sessionDate: string, underlying: 'NIFTY' | 'BANKNIFTY'): Promise<SessionState> {
  const res = await pool.query<{ state_checkpoint: SessionState }>(
    `SELECT state_checkpoint FROM session_statistics WHERE session_date = $1 AND underlying = $2`,
    [sessionDate, underlying]
  );
  if (res.rows[0]?.state_checkpoint) {
    return res.rows[0].state_checkpoint;
  }
  return createEmptyState(sessionDate, underlying);
}

export function applyTick(
  state: SessionState,
  price: number,
  tickVolumeDelta: number,
  tsUtcMs: number
): void {
  const istMins = getIstMinutesSinceMidnight(new Date(tsUtcMs));
  const isOpeningRange = istMins >= 9 * 60 + 15 && istMins < 9 * 60 + 30;

  if (state.openPrice === null) state.openPrice = price;
  if (state.runningHigh === null || price > state.runningHigh) state.runningHigh = price;
  if (state.runningLow === null || price < state.runningLow) state.runningLow = price;

  if (isOpeningRange) {
    state.openingRangeHigh = state.openingRangeHigh === null ? price : Math.max(state.openingRangeHigh, price);
    state.openingRangeLow = state.openingRangeLow === null ? price : Math.min(state.openingRangeLow, price);
  }

  if (tickVolumeDelta > 0) {
    state.cumVolume += tickVolumeDelta;
    state.cumPV += price * tickVolumeDelta;
    state.sessionVwap = state.cumPV / state.cumVolume;
  }

  if (state.sessionVwap !== null && state.lastTickTs !== null) {
    const dtSec = Math.min(Math.max((tsUtcMs - state.lastTickTs) / 1000, 0), 30);
    const side: 'ABOVE' | 'BELOW' = price >= state.sessionVwap ? 'ABOVE' : 'BELOW';
    if (state.lastSideOfVwap && side !== state.lastSideOfVwap) {
      state.vwapCrossovers += 1;
    }
    if (side === 'ABOVE') state.secsAboveVwap += dtSec;
    else state.secsBelowVwap += dtSec;
    state.lastSideOfVwap = side;
  }

  state.lastTickTs = tsUtcMs;
}

export async function persistCheckpoint(state: SessionState, lastPrice: number | null): Promise<void> {
  await pool.query(
    `INSERT INTO session_statistics (
      session_date, underlying, updated_at, open_price, running_high, running_low, close_price,
      opening_range_high, opening_range_low, cum_volume, cum_pv, session_vwap,
      vwap_crossovers, vwap_rejections, secs_above_vwap, secs_below_vwap,
      trend_state, state_checkpoint
    ) VALUES (
      $1,$2,NOW(),$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17
    )
    ON CONFLICT (session_date, underlying) DO UPDATE SET
      updated_at = NOW(),
      open_price = EXCLUDED.open_price,
      running_high = EXCLUDED.running_high,
      running_low = EXCLUDED.running_low,
      close_price = EXCLUDED.close_price,
      opening_range_high = EXCLUDED.opening_range_high,
      opening_range_low = EXCLUDED.opening_range_low,
      cum_volume = EXCLUDED.cum_volume,
      cum_pv = EXCLUDED.cum_pv,
      session_vwap = EXCLUDED.session_vwap,
      vwap_crossovers = EXCLUDED.vwap_crossovers,
      vwap_rejections = EXCLUDED.vwap_rejections,
      secs_above_vwap = EXCLUDED.secs_above_vwap,
      secs_below_vwap = EXCLUDED.secs_below_vwap,
      trend_state = EXCLUDED.trend_state,
      state_checkpoint = EXCLUDED.state_checkpoint`,
    [
      state.sessionDate,
      state.underlying,
      state.openPrice,
      state.runningHigh,
      state.runningLow,
      lastPrice,
      state.openingRangeHigh,
      state.openingRangeLow,
      Math.round(state.cumVolume),
      state.cumPV,
      state.sessionVwap,
      state.vwapCrossovers,
      state.vwapRejections,
      Math.round(state.secsAboveVwap),
      Math.round(state.secsBelowVwap),
      state.trendState,
      JSON.stringify(state),
    ]
  );
}

export async function recordGapIfDetected(state: SessionState, nowMs: number, reason: string): Promise<void> {
  if (state.lastTickTs === null) return;
  const gapMs = nowMs - state.lastTickTs;
  if (gapMs > 15_000) {
    const startIso = new Date(state.lastTickTs).toISOString();
    const endIso = new Date(nowMs).toISOString();
    state.missingIntervals.push({ start: startIso, end: endIso, reason });
    await logQualityIssue(
      state.sessionDate,
      'RECONCILER',
      'WARN',
      `Detected ${Math.round(gapMs / 1000)}s feed gap for ${state.underlying}: ${reason}`,
      startIso,
      endIso
    );
  }
}
