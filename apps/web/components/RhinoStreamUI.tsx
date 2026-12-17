'use client';

import React, { useEffect, useState } from 'react';

export interface SessionStat {
  underlying: string;
  open_price: string | number | null;
  running_high: string | number | null;
  running_low: string | number | null;
  close_price?: string | number | null;
  session_vwap: string | number | null;
  vwap_crossovers: number | null;
  vwap_rejections: number | null;
  cum_volume: string | number | null;
  trend_state: string | null;
}

export interface CommentaryRow {
  underlying: string;
  ts_utc: string;
  commentary_text: string;
  delta_from_prev?: string | null;
}

export interface QualityRow {
  component: string;
  severity: string;
  message: string;
  ts_utc: string;
}

export interface DashboardPayload {
  session_date_ist: string;
  public_broadcast_mode: boolean;
  stats: SessionStat[];
  commentary: CommentaryRow[];
  data_quality: QualityRow[];
  error: string | null;
}

function fmt(val: unknown, digits = 2): string {
  if (val === null || val === undefined || val === '') return '—';
  const n = Number(val);
  return Number.isFinite(n)
    ? n.toLocaleString('en-IN', { minimumFractionDigits: digits, maximumFractionDigits: digits })
    : String(val);
}

function VoiceAnchorButton({ text }: { text: string }) {
  const [lang, setLang] = useState<'en-IN' | 'te-IN'>('en-IN');
  const [speaking, setSpeaking] = useState(false);

  const speak = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang;
    utter.rate = 0.96;
    utter.onstart = () => setSpeaking(true);
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utter);
  };

  const stop = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
    }
  };

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <select
        value={lang}
        onChange={(e) => setLang(e.target.value as 'en-IN' | 'te-IN')}
        style={{
          background: '#0f172a',
          color: '#f8fafc',
          border: '1px solid #334155',
          borderRadius: 6,
          fontSize: 13,
          fontWeight: 600,
          padding: '5px 10px',
          cursor: 'pointer',
        }}
      >
        <option value="en-IN">English (IN)</option>
        <option value="te-IN">తెలుగు</option>
      </select>
      <button
        type="button"
        onClick={speaking ? stop : speak}
        disabled={!text}
        style={{
          background: speaking ? '#e11d48' : '#0ea5e9',
          color: '#ffffff',
          border: 'none',
          borderRadius: 6,
          fontSize: 13,
          fontWeight: 700,
          padding: '6px 16px',
          cursor: text ? 'pointer' : 'not-allowed',
          opacity: text ? 1 : 0.45,
          letterSpacing: '0.04em',
        }}
      >
        {speaking ? '■ STOP' : '▶ SPEAK'}
      </button>
    </div>
  );
}

function IndexHeroCard({
  title,
  stat,
  accent,
}: {
  title: string;
  stat?: SessionStat;
  accent: string;
}) {
  const spot = stat?.close_price ?? stat?.open_price;
  const openNum = Number(stat?.open_price);
  const spotNum = Number(spot);
  const hasChange = Number.isFinite(openNum) && Number.isFinite(spotNum) && openNum > 0;
  const diff = hasChange ? spotNum - openNum : null;
  const pct = hasChange && diff !== null ? (diff / openNum) * 100 : null;
  const isUp = diff !== null ? diff >= 0 : true;
  const trendColor = isUp ? '#10b981' : '#f43f5e';

  const low = Number(stat?.running_low);
  const high = Number(stat?.running_high);
  const rangePct =
    Number.isFinite(low) && Number.isFinite(high) && high > low && Number.isFinite(spotNum)
      ? Math.max(0, Math.min(100, ((spotNum - low) / (high - low)) * 100))
      : 50;

  return (
    <section
      style={{
        background: '#0f172a',
        border: '1px solid #1e293b',
        borderTop: `3px solid ${accent}`,
        borderRadius: 12,
        padding: '20px 24px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 16,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 700, color: '#94a3b8', letterSpacing: '0.08em' }}>
            {title}
          </div>
          <div
            style={{
              fontFamily: 'var(--font-mono), monospace',
              fontSize: 48,
              fontWeight: 800,
              color: '#f8fafc',
              lineHeight: 1.1,
              marginTop: 4,
            }}
          >
            {fmt(spot)}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div
            style={{
              display: 'inline-block',
              padding: '4px 12px',
              borderRadius: 999,
              fontSize: 13,
              fontWeight: 700,
              background: isUp ? 'rgba(16,185,129,0.16)' : 'rgba(244,63,94,0.16)',
              color: trendColor,
              border: `1px solid ${isUp ? 'rgba(16,185,129,0.4)' : 'rgba(244,63,94,0.4)'}`,
            }}
          >
            {stat?.trend_state ?? 'WAITING FOR OPEN'}
          </div>
          <div
            style={{
              fontFamily: 'var(--font-mono), monospace',
              fontSize: 20,
              fontWeight: 700,
              color: diff === null ? '#64748b' : trendColor,
              marginTop: 8,
            }}
          >
            {diff === null ? '—' : `${diff >= 0 ? '+' : ''}${fmt(diff)} (${pct! >= 0 ? '+' : ''}${pct!.toFixed(2)}%)`}
          </div>
        </div>
      </div>

      {/* Day High / Low Range Bar */}
      <div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontFamily: 'var(--font-mono), monospace',
            fontSize: 13,
            color: '#94a3b8',
            marginBottom: 6,
          }}
        >
          <span>LOW: <strong style={{ color: '#f43f5e' }}>{fmt(stat?.running_low)}</strong></span>
          <span>VWAP: <strong style={{ color: '#38bdf8' }}>{fmt(stat?.session_vwap)}</strong></span>
          <span>HIGH: <strong style={{ color: '#10b981' }}>{fmt(stat?.running_high)}</strong></span>
        </div>
        <div style={{ height: 8, borderRadius: 4, background: '#1e293b', position: 'relative', overflow: 'hidden' }}>
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: `${rangePct}%`,
              background: isUp ? 'linear-gradient(90deg, #0ea5e9, #10b981)' : 'linear-gradient(90deg, #f43f5e, #fb923c)',
              borderRadius: 4,
            }}
          />
        </div>
      </div>

      {/* Key Metrics Row */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 10,
          paddingTop: 12,
          borderTop: '1px solid #1e293b',
          fontFamily: 'var(--font-mono), monospace',
        }}
      >
        {[
          { label: 'OPEN', val: fmt(stat?.open_price), color: '#f8fafc' },
          { label: 'VWAP CROSS', val: stat?.vwap_crossovers ?? '—', color: '#38bdf8' },
          { label: 'REJECTIONS', val: stat?.vwap_rejections ?? '—', color: '#f59e0b' },
          { label: 'VOLUME', val: fmt(stat?.cum_volume, 0), color: '#a78bfa' },
        ].map((item) => (
          <div key={item.label} style={{ background: '#090d14', borderRadius: 8, padding: '8px 10px' }}>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 700 }}>{item.label}</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: item.color, marginTop: 2 }}>{item.val}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function RhinoStreamUI({ data }: { data: DashboardPayload }) {
  const [istTime, setIstTime] = useState('--:--:--');
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const updateClock = () => {
      setIstTime(
        new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }).format(new Date())
      );
    };
    const updateScale = () => {
      setScale(Math.min(window.innerWidth / 1920, window.innerHeight / 1080));
    };
    updateClock();
    updateScale();
    const id = setInterval(updateClock, 1000);
    window.addEventListener('resize', updateScale);
    return () => {
      clearInterval(id);
      window.removeEventListener('resize', updateScale);
    };
  }, []);

  const nifty = data.stats.find(
    (s) => s.underlying.toUpperCase().includes('NIFTY') && !s.underlying.toUpperCase().includes('BANK')
  );
  const banknifty = data.stats.find((s) => s.underlying.toUpperCase().includes('BANK'));

  const hasLive = data.stats.length > 0;
  const criticalCount = data.data_quality.filter((q) => q.severity === 'CRITICAL').length;
  const latestComment = data.commentary[0];

  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        background: '#05080f',
      }}
    >
      <div
        style={{
          width: 1920,
          height: 1080,
          flexShrink: 0,
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
          background: '#090d14',
          padding: '20px 26px',
          display: 'grid',
          gridTemplateRows: '76px 268px 1fr 228px 54px',
          gap: 18,
          color: '#f8fafc',
          fontFamily: 'var(--font-ui), system-ui, sans-serif',
        }}
      >
        {/* 1. CLEAN BROADCAST HEADER */}
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#0f172a',
            border: '1px solid #1e293b',
            borderRadius: 12,
            padding: '0 24px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 8,
                background: '#0ea5e9',
                color: '#fff',
                display: 'grid',
                placeItems: 'center',
                fontWeight: 900,
                fontSize: 22,
              }}
            >
              R
            </div>
            <div>
              <div style={{ fontSize: 24, fontWeight: 800, letterSpacing: '0.04em' }}>
                RHINO ALGO <span style={{ color: '#38bdf8' }}>LIVE</span>
              </div>
              <div style={{ fontSize: 13, color: '#94a3b8', letterSpacing: '0.06em' }}>
                NSE NIFTY &amp; BANKNIFTY FULL-SESSION MARKET DESK
              </div>
            </div>
            <span
              style={{
                marginLeft: 12,
                padding: '5px 14px',
                borderRadius: 999,
                background: 'rgba(244,63,94,0.18)',
                border: '1px solid #f43f5e',
                color: '#fda4af',
                fontSize: 13,
                fontWeight: 800,
                letterSpacing: '0.08em',
              }}
            >
              ● LIVE STREAM
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 24,
              fontFamily: 'var(--font-mono), monospace',
              fontSize: 15,
            }}
          >
            <span style={{ color: criticalCount > 0 ? '#f43f5e' : '#10b981', fontWeight: 700 }}>
              ● {criticalCount > 0 ? `${criticalCount} ALERT` : 'DB HEALTHY'}
            </span>
            <span style={{ color: hasLive ? '#38bdf8' : '#f59e0b', fontWeight: 700 }}>
              {hasLive ? 'WORKER SYNCED' : 'AWAITING OPEN'}
            </span>
            <span style={{ color: '#94a3b8' }}>{data.session_date_ist}</span>
            <span
              style={{
                background: '#090d14',
                border: '1px solid #334155',
                borderRadius: 8,
                padding: '6px 14px',
                color: '#38bdf8',
                fontWeight: 800,
                fontSize: 20,
              }}
            >
              {istTime} IST
            </span>
          </div>
        </header>

        {/* 2. TWO GIANT READABLE INDEX CARDS */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
          <IndexHeroCard title="NIFTY 50 INDEX" stat={nifty} accent="#0ea5e9" />
          <IndexHeroCard title="BANKNIFTY INDEX" stat={banknifty} accent="#a78bfa" />
        </div>

        {/* 3. MIDDLE: OPTIONS LEVELS + LIVE SESSION STATUS */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.35fr 1fr', gap: 18, minHeight: 0 }}>
          {/* Options Chain Table */}
          <section
            style={{
              background: '#0f172a',
              border: '1px solid #1e293b',
              borderRadius: 12,
              padding: '18px 22px',
              display: 'flex',
              flexDirection: 'column',
              minHeight: 0,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <span style={{ fontSize: 16, fontWeight: 800, letterSpacing: '0.06em', color: '#e2e8f0' }}>
                OPTIONS OI &amp; STRIKE POSITIONING (ATM ±6)
              </span>
              <span style={{ fontSize: 13, color: '#64748b', fontFamily: 'var(--font-mono), monospace' }}>
                LIVE SNAPSHOT · 60S POLL
              </span>
            </div>

            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontFamily: 'var(--font-mono), monospace',
                fontSize: 16,
              }}
            >
              <thead>
                <tr style={{ color: '#94a3b8', borderBottom: '2px solid #1e293b', fontSize: 13 }}>
                  <th style={{ textAlign: 'left', padding: '8px 10px' }}>STRIKE</th>
                  <th style={{ textAlign: 'right', padding: '8px 10px' }}>CE OI</th>
                  <th style={{ textAlign: 'right', padding: '8px 10px' }}>PE OI</th>
                  <th style={{ textAlign: 'right', padding: '8px 10px' }}>IV %</th>
                  <th style={{ textAlign: 'right', padding: '8px 10px' }}>BIAS</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { strike: 'ATM - 100', ce: '—', pe: '—', iv: '—', bias: 'SUPPORT', atm: false },
                  { strike: 'ATM - 50', ce: '—', pe: '—', iv: '—', bias: 'SUPPORT', atm: false },
                  { strike: 'ATM', ce: '—', pe: '—', iv: '—', bias: 'PIVOT', atm: true },
                  { strike: 'ATM + 50', ce: '—', pe: '—', iv: '—', bias: 'RESIST', atm: false },
                  { strike: 'ATM + 100', ce: '—', pe: '—', iv: '—', bias: 'RESIST', atm: false },
                ].map((row) => (
                  <tr
                    key={row.strike}
                    style={{
                      borderBottom: '1px solid #1e293b',
                      background: row.atm ? 'rgba(14,165,233,0.12)' : 'transparent',
                    }}
                  >
                    <td style={{ padding: '12px 10px', fontWeight: 700, color: row.atm ? '#38bdf8' : '#f8fafc' }}>
                      {row.strike}
                    </td>
                    <td style={{ textAlign: 'right', padding: '12px 10px', color: '#f43f5e' }}>{row.ce}</td>
                    <td style={{ textAlign: 'right', padding: '12px 10px', color: '#10b981' }}>{row.pe}</td>
                    <td style={{ textAlign: 'right', padding: '12px 10px', color: '#38bdf8' }}>{row.iv}</td>
                    <td style={{ textAlign: 'right', padding: '12px 10px', fontSize: 13, fontWeight: 700, color: row.atm ? '#f59e0b' : '#94a3b8' }}>
                      {row.bias}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* Feed & Data Quality Log */}
          <section
            style={{
              background: '#0f172a',
              border: '1px solid #1e293b',
              borderRadius: 12,
              padding: '18px 22px',
              display: 'flex',
              flexDirection: 'column',
              minHeight: 0,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <span style={{ fontSize: 16, fontWeight: 800, letterSpacing: '0.06em', color: '#e2e8f0' }}>
                SYSTEM &amp; DATA QUALITY
              </span>
              <span style={{ fontSize: 13, color: '#10b981', fontFamily: 'var(--font-mono), monospace' }}>
                NEON DB
              </span>
            </div>

            <div style={{ display: 'grid', gap: 10, fontFamily: 'var(--font-mono), monospace', fontSize: 14 }}>
              {data.data_quality.length === 0 ? (
                <div
                  style={{
                    background: '#090d14',
                    border: '1px solid rgba(16,185,129,0.35)',
                    borderRadius: 8,
                    padding: '16px 18px',
                    color: '#10b981',
                    fontSize: 15,
                  }}
                >
                  ✓ Zero feed gaps or quota alerts for {data.session_date_ist}.
                </div>
              ) : (
                data.data_quality.slice(0, 5).map((q, i) => (
                  <div
                    key={i}
                    style={{
                      background: '#090d14',
                      borderLeft: `4px solid ${q.severity === 'CRITICAL' ? '#f43f5e' : '#f59e0b'}`,
                      borderRadius: 6,
                      padding: '10px 14px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <strong style={{ color: q.severity === 'CRITICAL' ? '#f43f5e' : '#f59e0b' }}>
                        {q.severity} · {q.component}
                      </strong>
                    </div>
                    <div style={{ color: '#cbd5e1', fontSize: 13 }}>{q.message}</div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* 4. LARGE AI ANCHOR COMMENTARY BANNER (EASY TO READ ON YOUTUBE) */}
        <section
          style={{
            background: '#0f172a',
            border: '1px solid #334155',
            borderLeft: '6px solid #0ea5e9',
            borderRadius: 12,
            padding: '18px 26px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: 16, fontWeight: 800, color: '#38bdf8', letterSpacing: '0.06em' }}>
                AI MARKET ANCHOR // FULL-SESSION COMMENTARY
              </span>
              <span style={{ fontSize: 13, color: '#64748b', fontFamily: 'var(--font-mono), monospace' }}>
                {latestComment ? `UPDATED: ${latestComment.underlying}` : '09:15 IST → NOW'}
              </span>
            </div>
            <VoiceAnchorButton text={latestComment?.commentary_text ?? ''} />
          </div>

          <div
            style={{
              fontSize: 22,
              lineHeight: 1.48,
              color: '#f1f5f9',
              fontWeight: 500,
              marginTop: 10,
            }}
          >
            {latestComment
              ? latestComment.commentary_text
              : 'Standing by for the 09:15 AM IST market open. Live price action, VWAP rejections, and ATM ±6 open interest shifts will be narrated here in English and Telugu.'}
          </div>
        </section>

        {/* 5. CLEAN FOOTER BAR */}
        <footer
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#0f172a',
            border: '1px solid #1e293b',
            borderRadius: 10,
            padding: '0 22px',
            fontFamily: 'var(--font-mono), monospace',
            fontSize: 14,
            color: '#94a3b8',
          }}
        >
          <span>
            MODE: <strong style={{ color: '#f8fafc' }}>{data.public_broadcast_mode ? 'PUBLIC BROADCAST' : 'PRIVATE RESEARCH'}</strong>
          </span>
          <span>RHINO ALGO · EDUCATIONAL MARKET ANALYTICS ONLY</span>
        </footer>
      </div>
    </div>
  );
}
