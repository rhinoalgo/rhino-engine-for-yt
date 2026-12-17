import { pool } from './db.js';
import type { SessionState } from './sessionState.js';

export async function buildFullSessionContext(
  state: SessionState,
  nowUtc: Date = new Date()
): Promise<Record<string, unknown>> {
  const [prevRes, candlesRes, eventsRes, oiRes, prevCommentRes] = await Promise.all([
    pool.query(
      `SELECT session_date, open_price, running_high, running_low, close_price, session_vwap
       FROM session_statistics
       WHERE underlying = $1 AND session_date < $2
       ORDER BY session_date DESC LIMIT 1`,
      [state.underlying, state.sessionDate]
    ),
    pool.query(
      `SELECT timeframe, bucket_start, open, high, low, close, volume, vwap, source
       FROM market_candles
       WHERE session_date = $1 AND symbol = $2 AND bucket_start <= $3
       ORDER BY timeframe, bucket_start ASC`,
      [state.sessionDate, state.underlying, nowUtc.toISOString()]
    ),
    pool.query(
      `SELECT ts_utc, timeframe, event_type, severity, price_level, details_json
       FROM market_events
       WHERE session_date = $1 AND underlying = $2 AND ts_utc <= $3
       ORDER BY ts_utc ASC`,
      [state.sessionDate, state.underlying, nowUtc.toISOString()]
    ),
    pool.query(
      `SELECT strike_price, option_type, baseline_oi, current_oi, delta_from_open, ts_utc
       FROM oi_history
       WHERE session_date = $1 AND underlying = $2 AND ts_utc <= $3
       ORDER BY ts_utc DESC LIMIT 40`,
      [state.sessionDate, state.underlying, nowUtc.toISOString()]
    ),
    pool.query(
      `SELECT id, ts_utc, commentary_text, delta_from_prev
       FROM commentary_history
       WHERE session_date = $1 AND underlying = $2
       ORDER BY ts_utc DESC LIMIT 1`,
      [state.sessionDate, state.underlying]
    ),
  ]);

  const byTimeframe: Record<string, unknown[]> = {
    '1m': [],
    '3m': [],
    '5m': [],
    '15m': [],
    '30m': [],
    '1d': [],
  };
  for (const row of candlesRes.rows) {
    byTimeframe[row.timeframe]?.push(row);
  }

  const totalVwapSecs = state.secsAboveVwap + state.secsBelowVwap;
  const timeAbovePct = totalVwapSecs > 0 ? (state.secsAboveVwap / totalVwapSecs) * 100 : null;
  const completenessPct = Math.max(0, 100 - state.missingIntervals.length * 2.5);

  return {
    session_date_ist: state.sessionDate,
    underlying: state.underlying,
    analysis_window_end_utc: nowUtc.toISOString(),
    data_quality: {
      completeness_pct: Number(completenessPct.toFixed(2)),
      missing_intervals: state.missingIntervals,
    },
    previous_session: prevRes.rows[0] ?? null,
    opening_behavior: {
      open_price: state.openPrice,
      opening_range_high: state.openingRangeHigh,
      opening_range_low: state.openingRangeLow,
    },
    session_stats: {
      running_high: state.runningHigh,
      running_low: state.runningLow,
      session_vwap: state.sessionVwap,
      vwap_crossovers: state.vwapCrossovers,
      vwap_rejections: state.vwapRejections,
      time_above_vwap_pct: timeAbovePct !== null ? Number(timeAbovePct.toFixed(1)) : null,
      cum_volume: state.cumVolume,
      trend_state: state.trendState,
    },
    multi_timeframe_candles: byTimeframe,
    events_since_open: eventsRes.rows,
    recent_oi_snapshots: oiRes.rows,
    previous_commentary: prevCommentRes.rows[0] ?? null,
  };
}
