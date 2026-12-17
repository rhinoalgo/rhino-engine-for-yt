import { NextResponse } from 'next/server';
import { Pool } from 'pg';

export const dynamic = 'force-dynamic';

let pool: Pool | null = null;
function getPool(): Pool {
  if (!pool) {
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL is not configured');
    }
    pool = new Pool({ connectionString: process.env.DATABASE_URL });
  }
  return pool;
}

export async function GET() {
  const istDate = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

  try {
    const db = getPool();
    const [statsRes, commentRes, qualityRes, oiRes] = await Promise.all([
      db.query(`SELECT * FROM session_statistics WHERE session_date = $1 ORDER BY underlying`, [istDate]),
      db.query(
        `SELECT underlying, ts_utc, commentary_text, delta_from_prev
         FROM commentary_history WHERE session_date = $1 ORDER BY ts_utc DESC LIMIT 6`,
        [istDate]
      ),
      db.query(
        `SELECT component, severity, message, ts_utc
         FROM data_quality_logs WHERE session_date = $1 ORDER BY ts_utc DESC LIMIT 6`,
        [istDate]
      ),
      db.query(
        `SELECT DISTINCT ON (underlying, strike_price, option_type)
           underlying, strike_price, option_type, baseline_oi, current_oi, delta_from_open, ts_utc
         FROM oi_history
         WHERE session_date = $1
         ORDER BY underlying, strike_price, option_type, ts_utc DESC`,
        [istDate]
      ),
    ]);

    return NextResponse.json({
      session_date_ist: istDate,
      public_broadcast_mode: process.env.PUBLIC_BROADCAST_MODE === 'true',
      stats: statsRes.rows,
      commentary: commentRes.rows,
      data_quality: qualityRes.rows,
      oi_latest: oiRes.rows,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Database error' },
      { status: 500 }
    );
  }
}
