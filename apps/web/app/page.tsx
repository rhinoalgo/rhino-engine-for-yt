import { Pool } from 'pg';
import RhinoStreamUI, { type DashboardPayload } from '../components/RhinoStreamUI';

export const dynamic = 'force-dynamic';

let pool: Pool | null = null;
function getPool(): Pool {
  if (!pool) {
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL is not configured in Vercel Environment Variables.');
    }
    pool = new Pool({ connectionString: process.env.DATABASE_URL });
  }
  return pool;
}

async function getSessionData(): Promise<DashboardPayload> {
  const istDate = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

  try {
    const db = getPool();
    const [statsRes, commentRes, qualityRes] = await Promise.all([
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
    ]);

    return {
      session_date_ist: istDate,
      public_broadcast_mode: process.env.PUBLIC_BROADCAST_MODE === 'true',
      stats: statsRes.rows,
      commentary: commentRes.rows,
      data_quality: qualityRes.rows,
      error: null,
    };
  } catch (err) {
    return {
      session_date_ist: istDate,
      public_broadcast_mode: process.env.PUBLIC_BROADCAST_MODE === 'true',
      stats: [],
      commentary: [],
      data_quality: [],
      error: err instanceof Error ? err.message : 'Database connection error',
    };
  }
}

export default async function DashboardPage() {
  const data = await getSessionData();
  return <RhinoStreamUI data={data} />;
}
