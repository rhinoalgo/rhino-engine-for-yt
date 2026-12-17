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

  const istTime = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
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
      ist_time: istTime,
      public_broadcast_mode: process.env.PUBLIC_BROADCAST_MODE === 'true',
      stats: statsRes.rows,
      commentary: commentRes.rows,
      data_quality: qualityRes.rows,
      error: null as string | null,
    };
  } catch (err) {
    return {
      session_date_ist: istDate,
      ist_time: istTime,
      public_broadcast_mode: process.env.PUBLIC_BROADCAST_MODE === 'true',
      stats: [],
      commentary: [],
      data_quality: [],
      error: err instanceof Error ? err.message : 'Database connection error',
    };
  }
}

function formatNum(val: unknown): string {
  if (val === null || val === undefined || val === '') return '—';
  const n = Number(val);
  return Number.isFinite(n) ? n.toLocaleString('en-IN', { maximumFractionDigits: 2 }) : String(val);
}

export default async function DashboardPage() {
  const data = await getSessionData();
  const hasStats = data.stats.length > 0;
  const criticalCount = data.data_quality.filter((q: { severity: string }) => q.severity === 'CRITICAL').length;

  const cards = hasStats
    ? data.stats
    : [
        { underlying: 'NIFTY 50', trend_state: 'AWAITING WORKER', open_price: null, running_high: null, running_low: null, session_vwap: null, vwap_crossovers: 0, cum_volume: 0 },
        { underlying: 'BANKNIFTY', trend_state: 'AWAITING WORKER', open_price: null, running_high: null, running_low: null, session_vwap: null, vwap_crossovers: 0, cum_volume: 0 },
      ];

  return (
    <main style={{ maxWidth: 1480, margin: '0 auto', padding: '18px 24px 32px' }}>
      {/* Auto-refresh every 15s for hands-free OBS / YouTube streaming */}
      <meta httpEquiv="refresh" content="15" />

      {/* Top Broadcast Header */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '14px 20px',
          borderRadius: 14,
          background: 'rgba(13, 19, 31, 0.82)',
          border: '1px solid rgba(0, 229, 255, 0.25)',
          boxShadow: '0 0 28px rgba(0, 229, 255, 0.08)',
          marginBottom: 18,
          backdropFilter: 'blur(12px)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            style={{
              width: 12,
              height: 12,
              borderRadius: '50%',
              background: hasStats ? '#00f5a0' : '#f59e0b',
              boxShadow: hasStats ? '0 0 14px #00f5a0' : '0 0 14px #f59e0b',
            }}
          />
          <div>
            <div style={{ fontSize: 19, fontWeight: 700, letterSpacing: '0.06em', color: '#f8fafc' }}>
              RHINO <span style={{ color: '#00e5ff' }}>GEX</span> · FULL-SESSION INTELLIGENCE
            </div>
            <div style={{ fontSize: 11, color: '#94a3b8', letterSpacing: '0.08em', textTransform: 'uppercase', marginTop: 2 }}>
              09:15 → CURRENT SESSION MEMORY · {data.public_broadcast_mode ? 'AUTHORIZED BROADCAST' : 'PRIVATE ANALYSIS MODE'}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontFamily: 'var(--font-mono), monospace' }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#00e5ff' }}>{data.ist_time} IST</div>
            <div style={{ fontSize: 11, color: '#64748b' }}>{data.session_date_ist}</div>
          </div>
          <div
            style={{
              padding: '6px 12px',
              borderRadius: 999,
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.06em',
              background: criticalCount > 0 ? 'rgba(239,68,68,0.18)' : 'rgba(0,245,160,0.14)',
              border: `1px solid ${criticalCount > 0 ? 'rgba(239,68,68,0.5)' : 'rgba(0,245,160,0.4)'}`,
              color: criticalCount > 0 ? '#fca5a5' : '#6ee7b7',
            }}
          >
            {criticalCount > 0 ? `ALERT: ${criticalCount}` : 'DB ONLINE'}
          </div>
        </div>
      </header>

      {data.error && (
        <div
          style={{
            marginBottom: 16,
            padding: '12px 16px',
            borderRadius: 10,
            background: 'rgba(239, 68, 68, 0.14)',
            border: '1px solid rgba(239, 68, 68, 0.45)',
            color: '#fecaca',
            fontSize: 13,
          }}
        >
          <strong>Database warning:</strong> {data.error}
        </div>
      )}

      {/* Main 16:9 Stream Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.35fr 1fr', gap: 18, alignItems: 'start' }}>
        {/* Left Column: Dual Command Cards */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {cards.map((s: Record<string, string | number | null>) => {
            const trend = String(s.trend_state ?? 'OPENING_BUILD');
            const isBull = trend.includes('UP');
            const isBear = trend.includes('DOWN');
            const accent = isBull ? '#00f5a0' : isBear ? '#ff4d6d' : '#00e5ff';

            return (
              <section
                key={String(s.underlying)}
                style={{
                  padding: 20,
                  borderRadius: 16,
                  background: 'linear-gradient(145deg, rgba(16,24,40,0.92), rgba(9,13,22,0.95))',
                  border: `1px solid ${accent}44`,
                  boxShadow: `0 0 30px ${accent}14`,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                    <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, letterSpacing: '0.04em' }}>
                      {s.underlying}
                    </h2>
                    <span style={{ fontSize: 11, color: '#64748b', fontFamily: 'var(--font-mono), monospace' }}>
                      SESSION VWAP ENGINE
                    </span>
                  </div>
                  <span
                    style={{
                      padding: '5px 12px',
                      borderRadius: 999,
                      fontSize: 11,
                      fontWeight: 700,
                      letterSpacing: '0.08em',
                      color: accent,
                      background: `${accent}1a`,
                      border: `1px solid ${accent}55`,
                    }}
                  >
                    {trend}
                  </span>
                </div>

                {/* KPI Strip */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                    gap: 12,
                    fontFamily: 'var(--font-mono), monospace',
                  }}
                >
                  {[
                    { label: 'OPEN', value: formatNum(s.open_price) },
                    { label: 'HIGH', value: formatNum(s.running_high), color: '#6ee7b7' },
                    { label: 'LOW', value: formatNum(s.running_low), color: '#fda4af' },
                    { label: 'VWAP', value: formatNum(s.session_vwap), color: '#00e5ff' },
                  ].map((kpi) => (
                    <div
                      key={kpi.label}
                      style={{
                        padding: '12px 14px',
                        borderRadius: 10,
                        background: 'rgba(5, 8, 15, 0.72)',
                        border: '1px solid rgba(148, 163, 184, 0.14)',
                      }}
                    >
                      <div style={{ fontSize: 10, color: '#64748b', letterSpacing: '0.08em', marginBottom: 4 }}>
                        {kpi.label}
                      </div>
                      <div style={{ fontSize: 18, fontWeight: 700, color: kpi.color ?? '#f1f5f9' }}>{kpi.value}</div>
                    </div>
                  ))}
                </div>

                {/* Secondary Telemetry */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginTop: 14,
                    paddingTop: 12,
                    borderTop: '1px solid rgba(148, 163, 184, 0.12)',
                    fontSize: 12,
                    color: '#94a3b8',
                    fontFamily: 'var(--font-mono), monospace',
                  }}
                >
                  <span>VWAP CROSSOVERS: <strong style={{ color: '#e2e8f0' }}>{s.vwap_crossovers ?? 0}</strong></span>
                  <span>VWAP REJECTIONS: <strong style={{ color: '#e2e8f0' }}>{s.vwap_rejections ?? 0}</strong></span>
                  <span>CUM VOL: <strong style={{ color: '#e2e8f0' }}>{formatNum(s.cum_volume)}</strong></span>
                </div>
              </section>
            );
          })}
        </div>

        {/* Right Column: AI Memory Commentary + Data Quality Feed */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <section
            style={{
              padding: 20,
              borderRadius: 16,
              background: 'rgba(13, 19, 31, 0.88)',
              border: '1px solid rgba(124, 58, 237, 0.35)',
              boxShadow: '0 0 28px rgba(124, 58, 237, 0.12)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, letterSpacing: '0.06em', color: '#c4b5fd' }}>
                AI MARKET ANCHOR · FULL-SESSION MEMORY
              </h2>
              <span style={{ fontSize: 11, color: '#64748b', fontFamily: 'var(--font-mono), monospace' }}>
                LIVE FEED
              </span>
            </div>

            {data.commentary.length === 0 ? (
              <div
                style={{
                  padding: 16,
                  borderRadius: 10,
                  background: 'rgba(5, 8, 15, 0.65)',
                  border: '1px dashed rgba(148, 163, 184, 0.25)',
                  color: '#94a3b8',
                  fontSize: 13,
                  lineHeight: 1.55,
                }}
              >
                Waiting for the persistent worker to push today&apos;s first full-session context analysis (09:15 IST → now). Once running, continuous narrative updates will stream here automatically.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {data.commentary.map(
                  (c: { underlying: string; ts_utc: string; commentary_text: string }, idx: number) => (
                    <div
                      key={idx}
                      style={{
                        padding: 14,
                        borderRadius: 10,
                        background: idx === 0 ? 'rgba(124, 58, 237, 0.12)' : 'rgba(5, 8, 15, 0.6)',
                        border: `1px solid ${idx === 0 ? 'rgba(124, 58, 237, 0.4)' : 'rgba(148, 163, 184, 0.12)'}`,
                      }}
                    >
                      <div
                        style={{
                          fontSize: 11,
                          color: '#a78bfa',
                          fontFamily: 'var(--font-mono), monospace',
                          marginBottom: 6,
                        }}
                      >
                        {c.underlying} · {String(c.ts_utc)}
                      </div>
                      <div style={{ fontSize: 13, lineHeight: 1.55, color: '#e2e8f0' }}>{c.commentary_text}</div>
                    </div>
                  )
                )}
              </div>
            )}
          </section>

          <section
            style={{
              padding: 18,
              borderRadius: 16,
              background: 'rgba(13, 19, 31, 0.82)',
              border: '1px solid rgba(148, 163, 184, 0.2)',
            }}
          >
            <h2 style={{ margin: '0 0 12px 0', fontSize: 13, fontWeight: 700, letterSpacing: '0.08em', color: '#94a3b8' }}>
              DATA QUALITY &amp; GAP MONITOR
            </h2>
            {data.data_quality.length === 0 ? (
              <div style={{ fontSize: 12, color: '#6ee7b7', fontFamily: 'var(--font-mono), monospace' }}>
                ✓ No feed gaps or quota alerts logged today.
              </div>
            ) : (
              data.data_quality.map(
                (q: { component: string; severity: string; message: string; ts_utc: string }, idx: number) => (
                  <div
                    key={idx}
                    style={{
                      padding: '8px 0',
                      borderBottom: '1px solid rgba(148, 163, 184, 0.1)',
                      fontSize: 12,
                      color: '#cbd5e1',
                    }}
                  >
                    <strong style={{ color: q.severity === 'CRITICAL' ? '#f87171' : '#fbbf24' }}>
                      [{q.severity}] {q.component}
                    </strong>{' '}
                    — {q.message}
                  </div>
                )
              )
            )}
          </section>
        </div>
      </div>

      {/* Bottom Broadcast Ticker */}
      <footer
        style={{
          marginTop: 18,
          padding: '10px 18px',
          borderRadius: 10,
          background: 'rgba(13, 19, 31, 0.72)',
          border: '1px solid rgba(148, 163, 184, 0.14)',
          fontSize: 11,
          color: '#64748b',
          fontFamily: 'var(--font-mono), monospace',
          display: 'flex',
          justifyContent: 'space-between',
        }}
      >
        <span>AUTO-REFRESH: 15s · SOURCE: NEON POSTGRESQL</span>
        <span>PUBLIC STREAMING REQUIRES AUTHORIZED EXCHANGE DATA FEED</span>
      </footer>
    </main>
  );
}
