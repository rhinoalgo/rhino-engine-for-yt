export const dynamic = 'force-dynamic';

async function getSessionData() {
  const baseUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000';
  const res = await fetch(`${baseUrl}/api/session`, { cache: 'no-store' });
  if (!res.ok) return null;
  return res.json();
}

export default async function DashboardPage() {
  const data = await getSessionData();

  return (
    <main style={{ maxWidth: 1100, margin: '0 auto' }}>
      <h1 style={{ fontSize: 24, marginBottom: 4 }}>Full-Session Market Intelligence Engine</h1>
      <p style={{ color: '#8b949e', marginTop: 0 }}>
        Session Date (IST): {data?.session_date_ist ?? '—'} · Mode: {data?.public_broadcast_mode ? 'Authorized Public Feed' : 'Private Analysis'}
      </p>

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16, marginTop: 20 }}>
        {(data?.stats ?? []).map((s: Record<string, string | number>) => (
          <div key={String(s.underlying)} style={{ background: '#161b22', padding: 16, borderRadius: 8, border: '1px solid #30363d' }}>
            <h2 style={{ margin: '0 0 8px 0', fontSize: 18 }}>{s.underlying}</h2>
            <p style={{ margin: '4px 0' }}>Open: {s.open_price ?? '—'} | H/L: {s.running_high ?? '—'} / {s.running_low ?? '—'}</p>
            <p style={{ margin: '4px 0' }}>VWAP: {s.session_vwap ?? '—'} | Crossovers: {s.vwap_crossovers ?? 0}</p>
            <p style={{ margin: '4px 0', color: '#8b949e' }}>Trend: {s.trend_state ?? '—'}</p>
          </div>
        ))}
      </section>

      <section style={{ marginTop: 28 }}>
        <h2 style={{ fontSize: 18 }}>Memory-Aware Commentary History</h2>
        {(data?.commentary ?? []).length === 0 ? (
          <p style={{ color: '#8b949e' }}>No commentary recorded for today yet.</p>
        ) : (
          (data.commentary as Array<{ underlying: string; ts_utc: string; commentary_text: string }>).map((c, idx) => (
            <div key={idx} style={{ background: '#161b22', padding: 14, borderRadius: 8, border: '1px solid #30363d', marginBottom: 10 }}>
              <div style={{ fontSize: 12, color: '#8b949e', marginBottom: 4 }}>{c.underlying} · {c.ts_utc}</div>
              <div>{c.commentary_text}</div>
            </div>
          ))
        )}
      </section>

      <section style={{ marginTop: 28 }}>
        <h2 style={{ fontSize: 18 }}>Data Quality & Gap Logs</h2>
        {(data?.data_quality ?? []).length === 0 ? (
          <p style={{ color: '#8b949e' }}>No gaps or quota warnings logged today.</p>
        ) : (
          (data.data_quality as Array<{ component: string; severity: string; message: string; ts_utc: string }>).map((q, idx) => (
            <div key={idx} style={{ padding: 10, borderBottom: '1px solid #30363d', fontSize: 13 }}>
              <strong>[{q.severity}] {q.component}</strong> — {q.message} ({q.ts_utc})
            </div>
          ))
        )}
      </section>
    </main>
  );
}
