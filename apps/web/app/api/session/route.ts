import { NextResponse } from 'next/server';
import { Pool } from 'pg';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

export async function GET() {
  const istDate = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

  const [statsRes, commentRes, qualityRes] = await Promise.all([
    pool.query(`SELECT * FROM session_statistics WHERE session_date = $1 ORDER BY underlying`, [istDate]),
    pool.query(
      `SELECT underlying, ts_utc, commentary_text, delta_from_prev
       FROM commentary_history WHERE session_date = $1 ORDER BY ts_utc DESC LIMIT 10`,
      [istDate]
    ),
    pool.query(
      `SELECT component, severity, message, ts_utc
       FROM data_quality_logs WHERE session_date = $1 ORDER BY ts_utc DESC LIMIT 10`,
      [istDate]
    ),
  ]);

  return NextResponse.json({
    session_date_ist: istDate,
    public_broadcast_mode: process.env.PUBLIC_BROADCAST_MODE === 'true',
    stats: statsRes.rows,
    commentary: commentRes.rows,
    data_quality: qualityRes.rows,
  });
}
