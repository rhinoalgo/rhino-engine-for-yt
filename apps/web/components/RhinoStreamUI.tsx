'use client';

import React, { useEffect, useRef, useState } from 'react';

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

/** Browser-native English (IN) / Telugu AI Voice Anchor */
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
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <select
        value={lang}
        onChange={(e) => setLang(e.target.value as 'en-IN' | 'te-IN')}
        style={{
          background: '#09101e',
          color: '#e2e8f0',
          border: '1px solid rgba(56,189,248,0.35)',
          borderRadius: 4,
          fontSize: 10,
          padding: '2px 4px',
        }}
      >
        <option value="en-IN">EN-IN</option>
        <option value="te-IN">తెలుగు</option>
      </select>
      <button
        type="button"
        onClick={speaking ? stop : speak}
        disabled={!text}
        style={{
          background: speaking ? 'rgba(255,71,105,0.2)' : 'rgba(0,229,255,0.16)',
          color: speaking ? '#fda4af' : '#7dd3fc',
          border: `1px solid ${speaking ? '#ff4769' : '#00e5ff'}`,
          borderRadius: 4,
          fontSize: 10,
          fontWeight: 700,
          padding: '2px 8px',
          cursor: text ? 'pointer' : 'not-allowed',
          opacity: text ? 1 : 0.5,
        }}
      >
        {speaking ? 'STOP' : 'SPEAK'}
      </button>
    </div>
  );
}

/** Animated 3D Particle Torus (Zero external dependencies) */
function TorusVisualizer() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let angle = 0;

    const particles: Array<{ u: number; v: number; color: string; size: number; pulse: number }> = [];
    const uSteps = 58;
    const vSteps = 22;
    for (let i = 0; i < uSteps; i++) {
      for (let j = 0; j < vSteps; j++) {
        const u = (i / uSteps) * Math.PI * 2;
        const v = (j / vSteps) * Math.PI * 2;
        const band = Math.sin(u * 3 + v * 2);
        const color =
          band > 0.55 ? '#00f5ff' : band > 0.15 ? '#a78bfa' : band > -0.35 ? '#38bdf8' : '#fbbf24';
        particles.push({
          u,
          v,
          color,
          size: band > 0.7 ? 2.1 : 1.25,
          pulse: Math.random() * Math.PI * 2,
        });
      }
    }

    const render = () => {
      const w = (canvas.width = canvas.offsetWidth * (window.devicePixelRatio || 1));
      const h = (canvas.height = canvas.offsetHeight * (window.devicePixelRatio || 1));
      ctx.clearRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2 + h * 0.02;
      const scale = Math.min(w, h) * 0.255;
      const R = 1.15;
      const r = 0.42;

      angle += 0.0045;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const tilt = 0.52;
      const cosT = Math.cos(tilt);
      const sinT = Math.sin(tilt);

      const glow = ctx.createRadialGradient(cx, cy, scale * 0.3, cx, cy, scale * 1.9);
      glow.addColorStop(0, 'rgba(0, 229, 255, 0.16)');
      glow.addColorStop(0.55, 'rgba(124, 58, 237, 0.09)');
      glow.addColorStop(1, 'rgba(5, 7, 12, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, scale * 1.9, 0, Math.PI * 2);
      ctx.fill();

      // Primary cyan orbital trajectory
      ctx.save();
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.32)';
      ctx.lineWidth = Math.max(1, w * 0.0014);
      ctx.beginPath();
      for (let t = 0; t <= 90; t++) {
        const u = (t / 90) * Math.PI * 2;
        const v = u * 2 + angle * 2;
        const x = (R + (r + 0.08) * Math.cos(v)) * Math.cos(u);
        const y = (R + (r + 0.08) * Math.cos(v)) * Math.sin(u);
        const z = (r + 0.08) * Math.sin(v);
        const rx = x * cosA - z * sinA;
        const rz = x * sinA + z * cosA;
        const ry = y * cosT - rz * sinT;
        const rz2 = y * sinT + rz * cosT;
        const p = 3.2 / (3.2 - rz2 * 0.65);
        const sx = cx + rx * scale * p;
        const sy = cy + ry * scale * p;
        if (t === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();

      // Secondary amber orbital trajectory
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.38)';
      ctx.beginPath();
      for (let t = 0; t <= 90; t++) {
        const u = (t / 90) * Math.PI * 2;
        const v = -u * 3 - angle * 1.4;
        const x = (R + (r + 0.11) * Math.cos(v)) * Math.cos(u);
        const y = (R + (r + 0.11) * Math.cos(v)) * Math.sin(u);
        const z = (r + 0.11) * Math.sin(v);
        const rx = x * cosA - z * sinA;
        const rz = x * sinA + z * cosA;
        const ry = y * cosT - rz * sinT;
        const rz2 = y * sinT + rz * cosT;
        const p = 3.2 / (3.2 - rz2 * 0.65);
        const sx = cx + rx * scale * p;
        const sy = cy + ry * scale * p;
        if (t === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
      ctx.restore();

      const projected = particles.map((pt) => {
        const x = (R + r * Math.cos(pt.v)) * Math.cos(pt.u);
        const y = (R + r * Math.cos(pt.v)) * Math.sin(pt.u);
        const z = r * Math.sin(pt.v);

        const rx = x * cosA - z * sinA;
        const rz = x * sinA + z * cosA;
        const ry = y * cosT - rz * sinT;
        const rz2 = y * sinT + rz * cosT;

        const persp = 3.2 / (3.2 - rz2 * 0.65);
        const alpha = Math.max(0.18, Math.min(0.95, (rz2 + 1.4) / 2.4));
        const twinkle = 0.85 + 0.25 * Math.sin(angle * 4 + pt.pulse);
        return {
          sx: cx + rx * scale * persp,
          sy: cy + ry * scale * persp,
          depth: rz2,
          radius: pt.size * persp * twinkle * (w / 620),
          color: pt.color,
          alpha,
        };
      });

      projected.sort((a, b) => a.depth - b.depth);
      for (const p of projected) {
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, Math.max(0.8, p.radius), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />;
}

/** Crisp SVG mini-chart for multi-timeframe cards */
function MiniSparkChart({ points, color }: { points: number[]; color: string }) {
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const poly = points
    .map((p, i) => `${(i / (points.length - 1)) * 100},${34 - ((p - min) / range) * 26}`)
    .join(' ');
  const fill = `0,38 ${poly} 100,38`;

  return (
    <svg viewBox="0 0 100 38" style={{ width: '100%', height: 42, display: 'block' }} preserveAspectRatio="none">
      <polygon points={fill} fill={`${color}22`} />
      <polyline points={poly} fill="none" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

export default function RhinoStreamUI({ data }: { data: DashboardPayload }) {
  const [istTime, setIstTime] = useState('--:--:--');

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
    updateClock();
    const id = setInterval(updateClock, 1000);
    return () => clearInterval(id);
  }, []);

  const nifty = data.stats.find(
    (s) => s.underlying.toUpperCase().includes('NIFTY') && !s.underlying.toUpperCase().includes('BANK')
  );
  const banknifty = data.stats.find((s) => s.underlying.toUpperCase().includes('BANK'));

  const hasLive = data.stats.length > 0;
  const criticalCount = data.data_quality.filter((q) => q.severity === 'CRITICAL').length;
  const latestComment = data.commentary[0];

  const panelStyle: React.CSSProperties = {
    background: 'rgba(10, 16, 28, 0.84)',
    border: '1px solid rgba(56, 189, 248, 0.22)',
    borderRadius: 10,
    padding: 12,
    boxShadow: 'inset 0 0 18px rgba(0, 229, 255, 0.04)',
    backdropFilter: 'blur(8px)',
  };

  const labelStyle: React.CSSProperties = {
    fontSize: 10,
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
    color: '#7dd3fc',
    fontWeight: 700,
    marginBottom: 8,
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background:
          'radial-gradient(circle at 50% 48%, rgba(0, 229, 255, 0.10), transparent 46%), linear-gradient(180deg, #05080f 0%, #070d18 100%)',
        color: '#e2e8f0',
        fontFamily: 'var(--font-inter), system-ui, sans-serif',
      }}
    >
      {/* Top Broadcast Header */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 20px',
          borderBottom: '1px solid rgba(56, 189, 248, 0.25)',
          background: 'rgba(6, 10, 18, 0.92)',
        }}
      >
        <div>
          <div style={{ fontSize: 17, fontWeight: 800, letterSpacing: '0.06em', color: '#f8fafc' }}>
            RHINO ALGO <span style={{ color: '#00f5ff' }}>//</span> FULL-SESSION MARKET INTELLIGENCE ENGINE
          </div>
          <div style={{ fontSize: 10, letterSpacing: '0.1em', color: '#94a3b8', marginTop: 2 }}>
            <span style={{ color: '#fb7185', fontWeight: 700 }}>● LIVE STREAM - NSE INDIA</span>
            {'  |  '}SESSION MEMORY: 09:15 AM – 03:30 PM IST
            {'  |  '}MODE: {data.public_broadcast_mode ? 'AUTHORIZED BROADCAST' : 'PRIVATE QUANT FEED'}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 18,
            fontFamily: 'var(--font-mono), monospace',
            fontSize: 12,
          }}
        >
          <div style={{ color: '#00f5ff', fontWeight: 700, fontSize: 15 }}>{istTime} IST</div>
          <div style={{ color: criticalCount > 0 ? '#f87171' : '#34d399', fontWeight: 700 }}>
            ● MEMORY: {criticalCount > 0 ? `${criticalCount} ALERT` : '100% HEALTH'}
          </div>
          <div style={{ color: '#a78bfa' }}>{hasLive ? 'LIVE DB SYNC' : 'AWAITING WORKER'}</div>
        </div>
      </header>

      {/* Secondary Spot Strip */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          padding: '6px 20px',
          borderBottom: '1px solid rgba(148, 163, 184, 0.14)',
          background: 'rgba(9, 14, 24, 0.85)',
          fontFamily: 'var(--font-mono), monospace',
          fontSize: 12,
        }}
      >
        <div style={{ display: 'flex', gap: 28 }}>
          <span>
            NIFTY: <strong style={{ color: '#34d399' }}>{fmt(nifty?.close_price ?? nifty?.open_price)}</strong>{' '}
            <span style={{ color: '#64748b' }}>VWAP {fmt(nifty?.session_vwap)}</span>
          </span>
          <span>
            BANKNIFTY:{' '}
            <strong style={{ color: '#34d399' }}>{fmt(banknifty?.close_price ?? banknifty?.open_price)}</strong>{' '}
            <span style={{ color: '#64748b' }}>VWAP {fmt(banknifty?.session_vwap)}</span>
          </span>
        </div>
        <div style={{ color: '#94a3b8' }}>SESSION DATE: {data.session_date_ist}</div>
      </div>

      {data.error && (
        <div
          style={{
            margin: '10px 20px 0',
            padding: '8px 12px',
            borderRadius: 6,
            background: 'rgba(239,68,68,0.16)',
            border: '1px solid #ef4444',
            fontSize: 12,
            color: '#fecaca',
          }}
        >
          DB Warning: {data.error}
        </div>
      )}

      {/* Main 3-Column Command Center */}
      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: '300px 1fr 330px',
          gap: 14,
          padding: '14px 20px',
          alignItems: 'stretch',
        }}
      >
        {/* LEFT COLUMN */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <section style={panelStyle}>
            <div style={labelStyle}>
              <span>INTRADAY SESSION METRICS</span>
              <span style={{ color: '#34d399' }}>{nifty?.trend_state ?? 'STANDBY'}</span>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                fontFamily: 'var(--font-mono), monospace',
              }}
            >
              <div>
                <div style={{ fontSize: 10, color: '#64748b' }}>NIFTY OPEN</div>
                <div style={{ fontSize: 22, fontWeight: 800, color: '#34d399' }}>{fmt(nifty?.open_price)}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 10, color: '#64748b' }}>CROSSOVERS</div>
                <div style={{ fontSize: 22, fontWeight: 800, color: '#38bdf8' }}>{nifty?.vwap_crossovers ?? 0}</div>
              </div>
            </div>
          </section>

          <section style={{ ...panelStyle, flex: 1 }}>
            <div style={labelStyle}>
              <span>HIERARCHICAL MULTI-TIMEFRAME</span>
              <span style={{ color: '#64748b' }}>1m → 30m</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {[
                { name: '1m EXECUTION', color: '#00f5ff', pts: [12, 16, 14, 19, 17, 23, 22, 26] },
                { name: '3m MOMENTUM', color: '#34d399', pts: [10, 11, 15, 13, 18, 20, 19, 25] },
                { name: '5m STRUCTURE', color: '#a78bfa', pts: [18, 16, 17, 14, 16, 19, 21, 22] },
                { name: '15m TREND', color: '#fbbf24', pts: [11, 13, 15, 16, 18, 19, 21, 24] },
              ].map((tf) => (
                <div
                  key={tf.name}
                  style={{
                    background: 'rgba(5,9,18,0.75)',
                    border: '1px solid rgba(148,163,184,0.14)',
                    borderRadius: 6,
                    padding: 6,
                  }}
                >
                  <div
                    style={{
                      fontSize: 9,
                      color: '#94a3b8',
                      marginBottom: 4,
                      fontFamily: 'var(--font-mono), monospace',
                    }}
                  >
                    {tf.name}
                  </div>
                  <MiniSparkChart points={tf.pts} color={tf.color} />
                </div>
              ))}
            </div>
            <div
              style={{
                marginTop: 10,
                paddingTop: 8,
                borderTop: '1px solid rgba(148,163,184,0.12)',
                fontSize: 11,
                fontFamily: 'var(--font-mono), monospace',
                color: '#94a3b8',
                display: 'grid',
                gap: 4,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>VWAP CROSSOVERS</span>
                <strong style={{ color: '#e2e8f0' }}>{nifty?.vwap_crossovers ?? 0}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>VWAP REJECTIONS</span>
                <strong style={{ color: '#e2e8f0' }}>{nifty?.vwap_rejections ?? 0}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>CUMULATIVE VOL</span>
                <strong style={{ color: '#38bdf8' }}>{fmt(nifty?.cum_volume, 0)}</strong>
              </div>
            </div>
          </section>
        </div>

        {/* CENTER COLUMN: 3D MARKET MEMORY TORUS */}
        <section
          style={{
            ...panelStyle,
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 420,
            overflow: 'hidden',
            border: '1px solid rgba(0, 229, 255, 0.3)',
          }}
        >
          <div style={{ textAlign: 'center', marginBottom: 4 }}>
            <span
              style={{
                display: 'inline-block',
                padding: '4px 14px',
                borderRadius: 999,
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: '0.1em',
                color: '#e0f2fe',
                background: 'rgba(14, 165, 233, 0.16)',
                border: '1px solid rgba(56, 189, 248, 0.45)',
              }}
            >
              FULL-SESSION 3D MARKET MEMORY RECONSTRUCTION (09:15 → NOW)
            </span>
          </div>

          <div style={{ position: 'relative', flex: 1, minHeight: 360 }}>
            <TorusVisualizer />

            <div
              style={{
                position: 'absolute',
                top: '14%',
                left: '4%',
                fontSize: 10,
                padding: '3px 8px',
                borderRadius: 4,
                background: 'rgba(5,9,18,0.8)',
                border: '1px solid rgba(56,189,248,0.45)',
                color: '#7dd3fc',
                fontFamily: 'var(--font-mono), monospace',
              }}
            >
              OPENING RANGE NODE
            </div>
            <div
              style={{
                position: 'absolute',
                top: '12%',
                right: '5%',
                fontSize: 10,
                padding: '3px 8px',
                borderRadius: 4,
                background: 'rgba(5,9,18,0.8)',
                border: '1px solid rgba(167,139,250,0.45)',
                color: '#c4b5fd',
                fontFamily: 'var(--font-mono), monospace',
              }}
            >
              SWING CLUSTER
            </div>
            <div
              style={{
                position: 'absolute',
                bottom: '16%',
                left: '6%',
                fontSize: 10,
                padding: '3px 8px',
                borderRadius: 4,
                background: 'rgba(5,9,18,0.8)',
                border: '1px solid rgba(251,191,36,0.45)',
                color: '#fde68a',
                fontFamily: 'var(--font-mono), monospace',
              }}
            >
              VWAP VECTOR
            </div>
            <div
              style={{
                position: 'absolute',
                bottom: '14%',
                right: '6%',
                fontSize: 10,
                padding: '3px 8px',
                borderRadius: 4,
                background: 'rgba(5,9,18,0.8)',
                border: '1px solid rgba(52,211,153,0.45)',
                color: '#6ee7b7',
                fontFamily: 'var(--font-mono), monospace',
              }}
            >
              OI MIGRATION FLOW
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: OPTIONS MATRIX + AI ANCHOR */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <section style={panelStyle}>
            <div style={labelStyle}>
              <span>OPTIONS INTELLIGENCE MATRIX</span>
              <span style={{ color: '#64748b' }}>CE / PE</span>
            </div>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: 11,
                fontFamily: 'var(--font-mono), monospace',
              }}
            >
              <thead>
                <tr style={{ color: '#64748b', borderBottom: '1px solid rgba(148,163,184,0.18)' }}>
                  <th style={{ textAlign: 'left', padding: '4px 0' }}>STRIKE</th>
                  <th style={{ textAlign: 'right', padding: '4px 0' }}>CE OI</th>
                  <th style={{ textAlign: 'right', padding: '4px 0' }}>PE OI</th>
                  <th style={{ textAlign: 'right', padding: '4px 0' }}>IV%</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { strike: 'ATM-100', ce: '—', pe: '—', iv: '—' },
                  { strike: 'ATM-50', ce: '—', pe: '—', iv: '—' },
                  { strike: 'ATM', ce: '—', pe: '—', iv: '—' },
                  { strike: 'ATM+50', ce: '—', pe: '—', iv: '—' },
                ].map((r) => (
                  <tr key={r.strike} style={{ borderBottom: '1px solid rgba(148,163,184,0.08)' }}>
                    <td style={{ padding: '5px 0', color: '#e2e8f0' }}>{r.strike}</td>
                    <td style={{ textAlign: 'right', color: '#34d399' }}>{r.ce}</td>
                    <td style={{ textAlign: 'right', color: '#fb7185' }}>{r.pe}</td>
                    <td style={{ textAlign: 'right', color: '#38bdf8' }}>{r.iv}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ marginTop: 10, fontSize: 10, color: '#64748b' }}>
              Live strike-wise OI &amp; Greeks populate automatically when the worker polls Upstox options snapshots.
            </div>
          </section>

          <section style={{ ...panelStyle, flex: 1, border: '1px solid rgba(167, 139, 250, 0.35)' }}>
            <div style={labelStyle}>
              <span style={{ color: '#c4b5fd' }}>AI ANCHOR COMMENTARY</span>
              <VoiceAnchorButton text={latestComment?.commentary_text ?? ''} />
            </div>
            <div
              style={{
                background: 'rgba(5, 9, 18, 0.78)',
                border: '1px solid rgba(167, 139, 250, 0.25)',
                borderRadius: 8,
                padding: 12,
                fontSize: 12.5,
                lineHeight: 1.55,
                color: '#e2e8f0',
              }}
            >
              {latestComment
                ? latestComment.commentary_text
                : 'Awaiting the worker’s first full-session context pass (09:15 IST → current timestamp). Continuous narrative updates comparing price action, VWAP rejections, and OI migration will stream here.'}
            </div>
          </section>
        </div>
      </div>

      {/* Bottom Broadcast Ticker */}
      <footer
        style={{
          padding: '8px 20px',
          borderTop: '1px solid rgba(56, 189, 248, 0.22)',
          background: 'rgba(6, 10, 18, 0.95)',
          fontFamily: 'var(--font-mono), monospace',
          fontSize: 11,
          color: '#94a3b8',
          display: 'flex',
          justifyContent: 'space-between',
        }}
      >
        <span>
          NIFTY H/L: {fmt(nifty?.running_high)} / {fmt(nifty?.running_low)} · BANKNIFTY H/L:{' '}
          {fmt(banknifty?.running_high)} / {fmt(banknifty?.running_low)}
        </span>
        <span>NEON POSTGRESQL · PRIVATE QUANT RESEARCH FEED</span>
      </footer>
    </div>
  );
}
