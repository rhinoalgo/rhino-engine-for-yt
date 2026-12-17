import { Pool } from 'pg';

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

async function getSessionData() {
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
         FROM commentary_history WHERE session_date = $1 ORDER BY ts_utc DESC LIMIT 10`,
        [istDate]
      ),
      db.query(
        `SELECT component, severity, message, ts_utc
         FROM data_quality_logs WHERE session_date = $1 ORDER BY ts_utc DESC LIMIT 10`,
        [istDate]
      ),
    ]);

    return {
      session_date_ist: istDate,
      public_broadcast_mode: process.env.PUBLIC_BROADCAST_MODE === 'true',
      stats: statsRes.rows,
      commentary: commentRes.rows,
      data_quality: qualityRes.rows,
      error: null as string | null,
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

  return (
    <main style={{ maxWidth: 1100, margin: '0 auto' }}>
      <h1 style={{ fontSize: 24, marginBottom: 4 }}>Full-Session Market Intelligence Engine</h1>
      <p style={{ color: '#8b949e', marginTop: 0 }}>
        Session Date (IST): {data.session_date_ist} · Mode:{' '}
        {data.public_broadcast_mode ? 'Authorized Public Feed' : 'Private Analysis'}
      </p>

      {data.error && (
        <div
          style={{
            background: '#2d1b1e',
            border: '1px solid #f85149',
            color: '#ffa198',
            padding: 14,
            borderRadius: 8,
            marginTop: 16,
          }}
        >
          <strong>Database warning:</strong> {data.error}
        </div>
      )}

      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: 16,
          marginTop: 20,
        }}
      >
        {data.stats.length === 0 ? (
          <div style={{ background: '#161b22', padding: 16, borderRadius: 8, border: '1px solid #30363d' }}>
            <p style={{ margin: 0, color: '#8b949e' }}>
              No session statistics recorded yet for {data.session_date_ist}. Once the worker runs, NIFTY and BANKNIFTY cards will appear here.
            </p>
          </div>
        ) : (
          data.stats.map((s: Record<string, string | number>) => (
            <div
              key={String(s.underlying)}
              style={{ background: '#161b22', padding: 16, borderRadius: 8, border: '1px solid #30363d' }}
            >
              <h2 style={{ margin: '0 0 8px 0', fontSize: 18 }}>{s.underlying}</h2>
              <p style={{ margin: '4px 0' }}>
                Open: {s.open_price ?? '—'} | H/L: {s.running_high ?? '—'} / {s.running_low ?? '—'}
              </p>
              <p style={{ margin: '4px 0' }}>
                VWAP: {s.session_vwap ?? '—'} | Crossovers: {s.vwap_crossovers ?? 0}
              </p>
              <p style={{ margin: '4px 0', color: '#8b949e' }}>Trend: {s.trend_state ?? '—'}</p>
            </div>
          ))
        )}
      </section>

      <section style={{ marginTop: 28 }}>
        <h2 style={{ fontSize: 18 }}>Memory-Aware Commentary History</h2>
        {data.commentary.length === 0 ? (
          <p style={{ color: '#8b949e' }}>No commentary recorded for today yet.</p>
        ) : (
          data.commentary.map(
            (c: { underlying: string; ts_utc: string; commentary_text: string }, idx: number) => (
              <div
                key={idx}
                style={{
                  background: '#161b22',
                  padding: 14,
                  borderRadius: 8,
                  border: '1px solid #30363d',
                  marginBottom: 10,
                }}
              >
                <div style={{ fontSize: 12, color: '#8b949e', marginBottom: 4 }}>
                  {c.underlying} · {String(c.ts_utc)}
                </div>
                <div>{c.commentary_text}</div>
              </div>
            )
          )
        )}
      </section>

      <section style={{ marginTop: 28 }}>
        <h2 style={{ fontSize: 18 }}>Data Quality & Gap Logs</h2>
        {data.data_quality.length === 0 ? (
          <p style={{ color: '#8b949e' }}>No gaps or quota warnings logged today.</p>
        ) : (
          data.data_quality.map(
            (q: { component: string; severity: string; message: string; ts_utc: string }, idx: number) => (
              <div key={idx} style={{ padding: 10, borderBottom: '1px solid #30363d', fontSize: 13 }}>
                <strong>
                  [{q.severity}] {q.component}
                </strong>{' '}
                — {q.message} ({String(q.ts_utc)})
              </div>
            )
          )
        )}
      </section>
    </main>
  );
}
