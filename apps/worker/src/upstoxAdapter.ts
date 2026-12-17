import { config } from './config.js';
import { pool, logQualityIssue } from './db.js';
import type { SessionState } from './sessionState.js';

export interface CandleRow {
  bucketStartIso: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  openInterest: number | null;
}

interface UpstoxChainItem {
  strike_price: number;
  expiry: string;
  underlying_spot_price: number;
  call_options?: {
    instrument_key: string;
    market_data?: { ltp?: number; volume?: number; oi?: number; prev_oi?: number };
    option_greeks?: { iv?: number; delta?: number; gamma?: number; theta?: number; vega?: number };
  };
  put_options?: {
    instrument_key: string;
    market_data?: { ltp?: number; volume?: number; oi?: number; prev_oi?: number };
    option_greeks?: { iv?: number; delta?: number; gamma?: number; theta?: number; vega?: number };
  };
}

export async function backfillIntraday1mCandles(
  sessionDate: string,
  instrumentKey: string,
  symbol: 'NIFTY' | 'BANKNIFTY'
): Promise<CandleRow[]> {
  if (!config.upstoxToken) return [];

  const encoded = encodeURIComponent(instrumentKey);
  const url = `https://api.upstox.com/v2/historical-candle/intraday/${encoded}/1minute`;
  const resp = await fetch(url, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${config.upstoxToken}`,
    },
  });

  if (!resp.ok) {
    await logQualityIssue(
      sessionDate,
      'RECONCILER',
      'WARN',
      `Intraday 1m backfill failed for ${symbol}: HTTP ${resp.status}`
    );
    return [];
  }

  const json = (await resp.json()) as {
    data?: { candles?: Array<[string, number, number, number, number, number, number]> };
  };
  const raw = json.data?.candles ?? [];

  const rows: CandleRow[] = [];
  for (const [ts, open, high, low, close, volume, oi] of raw) {
    const bucketIso = new Date(ts).toISOString();
    rows.push({
      bucketStartIso: bucketIso,
      open,
      high,
      low,
      close,
      volume,
      openInterest: oi ?? null,
    });
    await pool.query(
      `INSERT INTO market_candles (
        session_date, timeframe, bucket_start, instrument_key, symbol,
        open, high, low, close, volume, open_interest, source, is_final
      ) VALUES ($1,'1m',$2,$3,$4,$5,$6,$7,$8,$9,$10,'BACKFILL_REST',TRUE)
      ON CONFLICT (instrument_key, timeframe, bucket_start) DO NOTHING`,
      [sessionDate, bucketIso, instrumentKey, symbol, open, high, low, close, volume, oi ?? null]
    );
  }
  return rows;
}

export async function fetchOptionChainAtm6(
  state: SessionState,
  instrumentKey: string,
  expiryDate: string,
  strikeStep: number
): Promise<number | null> {
  if (!config.upstoxToken) return null;

  const url =
    `https://api.upstox.com/v2/option/chain?instrument_key=${encodeURIComponent(instrumentKey)}` +
    `&expiry_date=${encodeURIComponent(expiryDate)}`;

  const resp = await fetch(url, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${config.upstoxToken}`,
    },
  });

  if (!resp.ok) {
    await logQualityIssue(
      state.sessionDate,
      'OPTIONS_POLL',
      'WARN',
      `Option chain poll failed for ${state.underlying}: HTTP ${resp.status}`
    );
    return null;
  }

  const json = (await resp.json()) as { data?: UpstoxChainItem[] };
  const chain = json.data ?? [];
  if (chain.length === 0) return null;

  const spot = chain[0].underlying_spot_price;
  const atmStrike = Math.round(spot / strikeStep) * strikeStep;
  const minStrike = atmStrike - 6 * strikeStep;
  const maxStrike = atmStrike + 6 * strikeStep;
  const nowIso = new Date().toISOString();

  const filtered = chain.filter(
    (row) => row.strike_price >= minStrike && row.strike_price <= maxStrike
  );

  for (const row of filtered) {
    const sides: Array<{ type: 'CE' | 'PE'; opt: UpstoxChainItem['call_options'] }> = [
      { type: 'CE', opt: row.call_options },
      { type: 'PE', opt: row.put_options },
    ];

    for (const { type, opt } of sides) {
      if (!opt?.instrument_key) continue;
      const md = opt.market_data ?? {};
      const gk = opt.option_greeks ?? {};
      const strikeKey = `${row.strike_price}_${type}`;
      const currentOi = md.oi ?? null;
      const prevOi = md.prev_oi ?? null;
      const iv = gk.iv ?? null;

      // Capture opening session baseline once per strike
      if (state.oiBaselineByStrike[strikeKey] === undefined && currentOi !== null) {
        state.oiBaselineByStrike[strikeKey] = currentOi;
      }
      if (state.ivBaselineByStrike[strikeKey] === undefined && iv !== null) {
        state.ivBaselineByStrike[strikeKey] = iv;
      }

      const baselineOi = state.oiBaselineByStrike[strikeKey] ?? currentOi;
      const deltaFromOpen =
        currentOi !== null && baselineOi !== null ? currentOi - baselineOi : null;
      const deltaPrev =
        currentOi !== null && prevOi !== null ? currentOi - prevOi : null;
      const ivChangeOpen =
        iv !== null && state.ivBaselineByStrike[strikeKey] !== undefined
          ? iv - state.ivBaselineByStrike[strikeKey]
          : null;

      await pool.query(
        `INSERT INTO options_snapshots (
          session_date, snapshot_ts, underlying, expiry_date, strike_price, option_type,
          instrument_key, spot_price, ltp, volume, open_interest, oi_change_day, iv, quality_status
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'OK')
        ON CONFLICT (instrument_key, snapshot_ts) DO NOTHING`,
        [
          state.sessionDate,
          nowIso,
          state.underlying,
          row.expiry || expiryDate,
          row.strike_price,
          type,
          opt.instrument_key,
          spot,
          md.ltp ?? null,
          md.volume ?? null,
          currentOi,
          deltaPrev,
          iv,
        ]
      );

      await pool.query(
        `INSERT INTO oi_history (
          session_date, ts_utc, underlying, expiry_date, strike_price, option_type,
          baseline_oi, current_oi, delta_from_open, delta_prev_snap
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
        ON CONFLICT (session_date, underlying, expiry_date, strike_price, option_type, ts_utc) DO NOTHING`,
        [
          state.sessionDate,
          nowIso,
          state.underlying,
          row.expiry || expiryDate,
          row.strike_price,
          type,
          baselineOi,
          currentOi,
          deltaFromOpen,
          deltaPrev,
        ]
      );

      if (iv !== null) {
        await pool.query(
          `INSERT INTO iv_history (
            session_date, ts_utc, underlying, expiry_date, strike_price, option_type,
            iv, iv_change_open, iv_source
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'UPSTOX_V2_CHAIN')
          ON CONFLICT (session_date, underlying, expiry_date, strike_price, option_type, ts_utc) DO NOTHING`,
          [state.sessionDate, nowIso, state.underlying, row.expiry || expiryDate, row.strike_price, type, iv, ivChangeOpen]
        );
      }

      if (gk.delta !== undefined || gk.gamma !== undefined) {
        const gex =
          gk.gamma !== undefined && currentOi !== null
            ? Number((gk.gamma * currentOi * spot * spot * 0.01 * (type === 'CE' ? 1 : -1)).toFixed(2))
            : null;
        await pool.query(
          `INSERT INTO greeks_history (
            session_date, ts_utc, instrument_key, underlying, strike_price, option_type,
            delta, gamma, theta, vega, gamma_exposure, source
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'UPSTOX_V2_CHAIN')
          ON CONFLICT (instrument_key, ts_utc) DO NOTHING`,
          [
            state.sessionDate,
            nowIso,
            opt.instrument_key,
            state.underlying,
            row.strike_price,
            type,
            gk.delta ?? null,
            gk.gamma ?? null,
            gk.theta ?? null,
            gk.vega ?? null,
            gex,
          ]
        );
      }
    }
  }

  return spot;
}
