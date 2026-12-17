import { config } from './config.js';
import { pool } from './db.js';

export interface CandleRow {
  bucketStartIso: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  openInterest: number | null;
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

  if (!resp.ok) return [];
  const json = (await resp.json()) as { data?: { candles?: Array<[string, number, number, number, number, number, number]> } };
  const raw = json.data?.candles ?? [];

  const rows: CandleRow[] = [];
  for (const [ts, open, high, low, close, volume, oi] of raw) {
    rows.push({
      bucketStartIso: new Date(ts).toISOString(),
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
      [sessionDate, new Date(ts).toISOString(), instrumentKey, symbol, open, high, low, close, volume, oi ?? null]
    );
  }
  return rows;
}
