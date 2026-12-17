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
          background: '#060c18',
          color: '#e2e8f0',
          border: '1px solid rgba(0,238,255,0.4)',
          borderRadius: 4,
          fontSize: 10,
          fontFamily: 'var(--font-mono), monospace',
          padding: '2px 6px',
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
          background: speaking ? 'rgba(255,71,105,0.22)' : 'rgba(0,238,255,0.16)',
          color: speaking ? '#fda4af' : '#00eeff',
          border: `1px solid ${speaking ? '#ff4769' : '#00eeff'}`,
          borderRadius: 4,
          fontSize: 10,
          fontFamily: 'var(--font-head), sans-serif',
          fontWeight: 700,
          letterSpacing: '0.08em',
          padding: '3px 10px',
          cursor: text ? 'pointer' : 'not-allowed',
          opacity: text ? 1 : 0.45,
        }}
      >
        {speaking ? 'STOP' : 'SPEAK'}
      </button>
    </div>
  );
}

/** High-density 3D Particle Torus (Zero external deps, 60fps Canvas) */
function TorusHero() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let angle = 0;

    const particles: Array<{ u: number; v: number; color: string; size: number; pulse: number }> = [];
    const uSteps = 72;
    const vSteps = 28;
    for (let i = 0; i < uSteps; i++) {
      for (let j = 0; j < vSteps; j++) {
        const u = (i / uSteps) * Math.PI * 2;
        const v = (j / vSteps) * Math.PI * 2;
        const band = Math.sin(u * 4 + v * 2);
        const color =
          band > 0.55 ? '#00eeff' : band > 0.12 ? '#ff2ea6' : band > -0.35 ? '#9d7bff' : '#ffb800';
        particles.push({
          u,
          v,
          color,
          size: band > 0.65 ? 2.2 : 1.25,
          pulse: Math.random() * Math.PI * 2,
        });
      }
    }

    const render = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = (canvas.width = (canvas.clientWidth || 960) * dpr);
      const h = (canvas.height = (canvas.clientHeight || 680) * dpr);
      ctx.clearRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2 + h * 0.01;
      const scale = Math.min(w, h) * 0.275;
      const R = 1.22;
      const r = 0.44;

      angle += 0.0042;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const tilt = 0.50;
      const cosT = Math.cos(tilt);
      const sinT = Math.sin(tilt);

      // Ambient radial glow behind torus
      const glow = ctx.createRadialGradient(cx, cy, scale * 0.2, cx, cy, scale * 2.0);
      glow.addColorStop(0, 'rgba(0, 238, 255, 0.22)');
      glow.addColorStop(0.45, 'rgba(255, 46, 166, 0.09)');
      glow.addColorStop(0.75, 'rgba(157, 123, 255, 0.06)');
      glow.addColorStop(1, 'rgba(4, 7, 13, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, scale * 2.0, 0, Math.PI * 2);
      ctx.fill();

      // Draw 3 glowing orbital trajectories
      const drawArc = (stroke: string, freq: number, speed: number, offset: number) => {
        ctx.save();
        ctx.strokeStyle = stroke;
        ctx.lineWidth = Math.max(1.2, w * 0.0018);
        ctx.beginPath();
        for (let t = 0; t <= 120; t++) {
          const u = (t / 120) * Math.PI * 2;
          const v = u * freq + angle * speed + offset;
          const x = (R + (r + 0.09) * Math.cos(v)) * Math.cos(u);
          const y = (R + (r + 0.09) * Math.cos(v)) * Math.sin(u);
          const z = (r + 0.09) * Math.sin(v);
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
      };

      drawArc('rgba(0, 238, 255, 0.45)', 2, 2.1, 0);
      drawArc('rgba(255, 184, 0, 0.42)', -3, -1.5, 1.2);
      drawArc('rgba(255, 46, 166, 0.35)', 4, 1.2, 2.4);

      const projected = particles.map((pt) => {
        const spike = 1 + 0.055 * Math.max(0, Math.sin(pt.u * 6 + angle * 3 + pt.pulse));
        const x = (R + r * spike * Math.cos(pt.v)) * Math.cos(pt.u);
        const y = (R + r * spike * Math.cos(pt.v)) * Math.sin(pt.u);
        const z = r * spike * Math.sin(pt.v);

        const rx = x * cosA - z * sinA;
        const rz = x * sinA + z * cosA;
        const ry = y * cosT - rz * sinT;
        const rz2 = y * sinT + rz * cosT;

        const persp = 3.2 / (3.2 - rz2 * 0.65);
        const alpha = Math.max(0.18, Math.min(0.96, (rz2 + 1.5) / 2.5));
        const twinkle = 0.8 + 0.3 * Math.sin(angle * 4.5 + pt.pulse);
        return {
          sx: cx + rx * scale * persp,
          sy: cy + ry * scale * persp,
          depth: rz2,
          radius: pt.size * persp * twinkle * (w / 780),
          color: pt.color,
          alpha,
        };
      });

      projected.sort((a, b) => a.depth - b.depth);
      for (const p of projected) {
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, Math.max(0.85, p.radius), 0, Math.PI * 2);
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

/** Mini candlestick SVG chart */
function MiniCandles({ bars }: { bars: Array<[number, number, number, number]> }) {
  const lows = bars.map((b) => b[2]);
  const highs = bars.map((b) => b[1]);
  const min = Math.min(...lows);
  const max = Math.max(...highs);
  const rng = max - min || 1;
  const y = (p: number) => 6 + (1 - (p - min) / rng) * 58;

  return (
    <svg viewBox="0 0 160 70" style={{ width: '100%', height: '100%', display: 'block' }} preserveAspectRatio="none">
      <line x1="0" y1="24" x2="160" y2="24" stroke="rgba(0,238,255,0.09)" strokeWidth="1" />
      <line x1="0" y1="48" x2="160" y2="48" stroke="rgba(0,238,255,0.09)" strokeWidth="1" />
      {bars.map(([o, h, l, c], i) => {
        const x = 6 + i * (148 / bars.length);
        const bull = c >= o;
        const col = bull ? '#00ff9d' : '#ff4769';
        const top = y(Math.max(o, c));
        const bot = y(Math.min(o, c));
        return (
          <g key={i}>
            <line x1={x} y1={y(h)} x2={x} y2={y(l)} stroke={col} strokeWidth="1.2" />
            <rect x={x - 3} y={top} width="6" height={Math.max(2, bot - top)} fill={col} rx="0.5" />
          </g>
        );
      })}
    </svg>
  );
}

/** GEX Bar Chart SVG */
function GexBars() {
  const rows = [
    { strike: '-150', val: -22 },
    { strike: '-100', val: 38 },
    { strike: '-50', val: 66 },
    { strike: 'ATM', val: 92 },
    { strike: '+50', val: -48 },
    { strike: '+100', val: -74 },
    { strike: '+150', val: -28 },
  ];
  return (
    <svg viewBox="0 0 380 118" style={{ width: '100%', height: '100%', display: 'block' }}>
      <line x1="12" y1="58" x2="368" y2="58" stroke="rgba(0,238,255,0.35)" strokeWidth="1" />
      {rows.map((r, i) => {
        const x = 24 + i * 50;
        const h = Math.abs(r.val) * 0.48;
        const pos = r.val >= 0;
        return (
          <g key={r.strike}>
            <rect
              x={x}
              y={pos ? 58 - h : 58}
              width="28"
              height={h}
              fill={pos ? 'rgba(0,255,157,0.85)' : 'rgba(255,71,105,0.85)'}
              rx="2"
            />
            <text
              x={x + 14}
              y="112"
              textAnchor="middle"
              fill="#7f97b4"
              fontSize="10"
              fontFamily="var(--font-mono), monospace"
            >
              {r.strike}
            </text>
          </g>
        );
      })}
    </svg>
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

  const panel: React.CSSProperties = {
    background: 'rgba(8, 15, 28, 0.84)',
    border: '1px solid rgba(0, 238, 255, 0.25)',
    borderRadius: 6,
    boxShadow: 'inset 0 0 18px rgba(0, 238, 255, 0.05), 0 8px 26px rgba(0,0,0,0.45)',
    backdropFilter: 'blur(10px)',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
  };

  const panelHd: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '6px 12px',
    borderBottom: '1px solid rgba(0, 238, 255, 0.18)',
    background: 'rgba(0, 238, 255, 0.04)',
    fontFamily: 'var(--font-head), sans-serif',
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: '0.13em',
    color: '#00eeff',
  };

  const sampleBars = {
    '1m': [
      [10, 15, 8, 13], [13, 16, 11, 12], [12, 18, 11, 17], [17, 21, 15, 19], [19, 20, 14, 16],
      [16, 22, 15, 21], [21, 25, 19, 24], [24, 26, 20, 22], [22, 27, 21, 26], [26, 29, 23, 28],
    ] as Array<[number, number, number, number]>,
    '3m': [
      [14, 18, 12, 16], [16, 17, 11, 13], [13, 16, 10, 15], [15, 20, 14, 19], [19, 23, 17, 22],
      [22, 24, 18, 20], [20, 25, 19, 24], [24, 28, 22, 27], [27, 29, 24, 25], [25, 30, 24, 29],
    ] as Array<[number, number, number, number]>,
    '5m': [
      [20, 23, 16, 18], [18, 21, 15, 16], [16, 19, 13, 17], [17, 22, 16, 21], [21, 24, 18, 20],
      [20, 25, 19, 24], [24, 26, 20, 23], [23, 28, 22, 27], [27, 30, 25, 28], [28, 31, 26, 29],
    ] as Array<[number, number, number, number]>,
    '15m': [
      [12, 17, 10, 16], [16, 20, 14, 19], [19, 22, 16, 18], [18, 23, 17, 22], [22, 26, 20, 25],
      [25, 28, 22, 24], [24, 29, 23, 28], [28, 32, 26, 31], [31, 33, 27, 29], [29, 34, 28, 33],
    ] as Array<[number, number, number, number]>,
  };

  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        background:
          'radial-gradient(circle at 50% 48%, rgba(0,238,255,0.12), transparent 48%), radial-gradient(circle at 12% 88%, rgba(255,46,166,0.08), transparent 38%), #04070d',
      }}
    >
      <div
        style={{
          width: 1920,
          height: 1080,
          flexShrink: 0,
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
          padding: '12px 14px',
          display: 'grid',
          gridTemplateRows: '92px 1fr 164px',
          gap: 10,
          position: 'relative',
          background:
            'linear-gradient(rgba(0,238,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,238,255,0.03) 1px, transparent 1px), radial-gradient(circle at 50% 50%, rgba(12,26,48,0.55), #04070d 74%)',
          backgroundSize: '40px 40px, 40px 40px, 100% 100%',
        }}
      >
        {/* TOP BAR */}
        <header style={{ display: 'grid', gridTemplateRows: '46px 40px', gap: 6 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 16px',
              background: 'rgba(6,12,22,0.92)',
              border: '1px solid rgba(0,238,255,0.28)',
              borderRadius: 6,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 5,
                  border: '1px solid #00eeff',
                  display: 'grid',
                  placeItems: 'center',
                  fontFamily: 'var(--font-head), sans-serif',
                  fontWeight: 900,
                  color: '#00eeff',
                  boxShadow: '0 0 14px rgba(0,238,255,0.35)',
                }}
              >
                R
              </div>
              <div
                style={{
                  fontFamily: 'var(--font-head), sans-serif',
                  fontSize: 19,
                  fontWeight: 800,
                  letterSpacing: '0.1em',
                  color: '#fff',
                }}
              >
                RHINO ALGO <span style={{ color: '#00eeff' }}>//</span> FULL-SESSION MARKET INTELLIGENCE ENGINE
              </div>
              <div
                style={{
                  padding: '3px 10px',
                  borderRadius: 999,
                  border: '1px solid rgba(255,46,166,0.7)',
                  background: 'rgba(255,46,166,0.16)',
                  fontFamily: 'var(--font-mono), monospace',
                  fontSize: 11,
                  fontWeight: 700,
                  color: '#ff9dd2',
                }}
              >
                ● LIVE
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
              <span style={{ color: criticalCount > 0 ? '#ff4769' : '#00ff9d', fontWeight: 700 }}>
                ● MEM: {criticalCount > 0 ? `${criticalCount} ALERT` : '100% HEALTH'}
              </span>
              <span style={{ color: '#9d7bff', fontWeight: 700 }}>
                WORKER: {hasLive ? 'SYNCED' : 'STANDBY'}
              </span>
              <span style={{ color: '#7f97b4' }}>{data.session_date_ist}</span>
              <span
                style={{
                  fontFamily: 'var(--font-head), sans-serif',
                  fontSize: 17,
                  fontWeight: 700,
                  color: '#00eeff',
                  textShadow: '0 0 12px rgba(0,238,255,0.45)',
                }}
              >
                {istTime} IST
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 16px',
              background: 'rgba(7,13,24,0.88)',
              border: '1px solid rgba(0,238,255,0.2)',
              borderRadius: 6,
              fontFamily: 'var(--font-mono), monospace',
              fontSize: 13,
            }}
          >
            <div style={{ display: 'flex', gap: 36 }}>
              <span>
                <strong style={{ fontFamily: 'var(--font-head), sans-serif', color: '#bcd4f0' }}>NIFTY 50</strong>{' '}
                <strong style={{ fontSize: 18, color: '#00ff9d' }}>{fmt(nifty?.close_price ?? nifty?.open_price)}</strong>{' '}
                <span style={{ color: '#7f97b4', fontSize: 11 }}>
                  VWAP <b style={{ color: '#eef6ff' }}>{fmt(nifty?.session_vwap)}</b> · H{' '}
                  <b style={{ color: '#00ff9d' }}>{fmt(nifty?.running_high)}</b> / L{' '}
                  <b style={{ color: '#ff4769' }}>{fmt(nifty?.running_low)}</b>
                </span>
              </span>
              <span>
                <strong style={{ fontFamily: 'var(--font-head), sans-serif', color: '#bcd4f0' }}>BANKNIFTY</strong>{' '}
                <strong style={{ fontSize: 18, color: '#00ff9d' }}>
                  {fmt(banknifty?.close_price ?? banknifty?.open_price)}
                </strong>{' '}
                <span style={{ color: '#7f97b4', fontSize: 11 }}>
                  VWAP <b style={{ color: '#eef6ff' }}>{fmt(banknifty?.session_vwap)}</b> · H{' '}
                  <b style={{ color: '#00ff9d' }}>{fmt(banknifty?.running_high)}</b> / L{' '}
                  <b style={{ color: '#ff4769' }}>{fmt(banknifty?.running_low)}</b>
                </span>
              </span>
            </div>
            <span style={{ fontSize: 11, color: '#7f97b4' }}>
              MODE: <b style={{ color: '#ffb800' }}>{data.public_broadcast_mode ? 'PUBLIC BROADCAST' : 'PRIVATE QUANT FEED'}</b>
            </span>
          </div>
        </header>

        {/* MAIN 3-COLUMN GRID */}
        <main style={{ display: 'grid', gridTemplateColumns: '405px 1fr 445px', gap: 10, minHeight: 0 }}>
          {/* LEFT COLUMN */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0 }}>
            <section style={panel}>
              <div style={panelHd}>
                <span>SESSION METRICS // NIFTY</span>
                <span style={{ fontFamily: 'var(--font-mono), monospace', color: '#00ff9d', fontSize: 10 }}>
                  {nifty?.trend_state ?? 'STANDBY'}
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, padding: 10 }}>
                {[
                  { label: 'SESSION OPEN', val: fmt(nifty?.open_price), color: '#ffffff' },
                  { label: 'VWAP CROSSOVERS', val: String(nifty?.vwap_crossovers ?? 0), color: '#00eeff' },
                  { label: 'VWAP REJECTIONS', val: String(nifty?.vwap_rejections ?? 0), color: '#ffb800' },
                  { label: 'CUMULATIVE VOL', val: fmt(nifty?.cum_volume, 0), color: '#ff2ea6' },
                ].map((m) => (
                  <div
                    key={m.label}
                    style={{
                      background: 'rgba(5,10,20,0.75)',
                      border: '1px solid rgba(0,238,255,0.16)',
                      borderRadius: 5,
                      padding: '8px 10px',
                    }}
                  >
                    <div style={{ fontSize: 10, color: '#7f97b4', letterSpacing: '0.09em' }}>{m.label}</div>
                    <div
                      style={{
                        fontFamily: 'var(--font-mono), monospace',
                        fontSize: 21,
                        fontWeight: 800,
                        color: m.color,
                        marginTop: 2,
                      }}
                    >
                      {m.val}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section style={{ ...panel, flex: 1, minHeight: 0 }}>
              <div style={panelHd}>
                <span>MULTI-TIMEFRAME STRUCTURE</span>
                <span style={{ fontFamily: 'var(--font-mono), monospace', color: '#7f97b4', fontSize: 10 }}>
                  1M · 3M · 5M · 15M
                </span>
              </div>
              <div
                style={{
                  flex: 1,
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gridTemplateRows: '1fr 1fr',
                  gap: 8,
                  padding: 10,
                  minHeight: 0,
                }}
              >
                {[
                  { tf: '1m' as const, label: '1M EXEC', trend: 'BULLISH', color: '#00ff9d' },
                  { tf: '3m' as const, label: '3M MOM', trend: 'BULLISH', color: '#00ff9d' },
                  { tf: '5m' as const, label: '5M STRUCT', trend: 'NEUTRAL', color: '#ffb800' },
                  { tf: '15m' as const, label: '15M TREND', trend: 'BULLISH', color: '#00ff9d' },
                ].map((c) => (
                  <div
                    key={c.tf}
                    style={{
                      background: 'rgba(5,10,20,0.78)',
                      border: '1px solid rgba(0,238,255,0.16)',
                      borderRadius: 5,
                      padding: 8,
                      display: 'flex',
                      flexDirection: 'column',
                      minHeight: 0,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ fontFamily: 'var(--font-head), sans-serif', fontSize: 11, fontWeight: 700 }}>
                        {c.label}
                      </span>
                      <span
                        style={{
                          fontFamily: 'var(--font-mono), monospace',
                          fontSize: 9,
                          fontWeight: 700,
                          color: c.color,
                          border: `1px solid ${c.color}`,
                          padding: '1px 5px',
                          borderRadius: 3,
                        }}
                      >
                        {c.trend}
                      </span>
                    </div>
                    <div style={{ flex: 1, minHeight: 0 }}>
                      <MiniCandles bars={sampleBars[c.tf]} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* CENTER HERO: 3D PARTICLE TORUS */}
          <section style={{ ...panel, borderColor: 'rgba(0,238,255,0.42)' }}>
            <div style={panelHd}>
              <span>FULL-SESSION 3D MARKET MEMORY RECONSTRUCTION</span>
              <span style={{ fontFamily: 'var(--font-mono), monospace', color: '#7f97b4', fontSize: 10 }}>
                09:15 → NOW · LIVE MANIFOLD
              </span>
            </div>
            <div style={{ flex: 1, position: 'relative', minHeight: 0 }}>
              <TorusHero />

              {/* HUD Callout Lines */}
              <svg
                viewBox="0 0 1000 720"
                preserveAspectRatio="none"
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
              >
                <polyline points="200,76 285,76 340,210" fill="none" stroke="#00eeff" strokeWidth="1.5" opacity="0.8" />
                <circle cx="340" cy="210" r="4" fill="#00eeff" />
                <polyline points="800,76 715,76 660,215" fill="none" stroke="#ff2ea6" strokeWidth="1.5" opacity="0.8" />
                <circle cx="660" cy="215" r="4" fill="#ff2ea6" />
                <polyline points="200,625 290,625 355,495" fill="none" stroke="#ffb800" strokeWidth="1.5" opacity="0.8" />
                <circle cx="355" cy="495" r="4" fill="#ffb800" />
                <polyline points="800,625 710,625 650,490" fill="none" stroke="#9d7bff" strokeWidth="1.5" opacity="0.8" />
                <circle cx="650" cy="490" r="4" fill="#9d7bff" />
              </svg>

              <div
                style={{
                  position: 'absolute',
                  top: 32,
                  left: 24,
                  padding: '6px 12px',
                  background: 'rgba(6,12,24,0.88)',
                  border: '1px solid #00eeff',
                  borderRadius: 4,
                  fontFamily: 'var(--font-mono), monospace',
                }}
              >
                <div style={{ fontFamily: 'var(--font-head), sans-serif', fontSize: 10, color: '#00eeff' }}>
                  OPENING RANGE NODE
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, marginTop: 2 }}>
                  {fmt(nifty?.running_low, 0)} → {fmt(nifty?.running_high, 0)}
                </div>
              </div>

              <div
                style={{
                  position: 'absolute',
                  top: 32,
                  right: 24,
                  padding: '6px 12px',
                  background: 'rgba(6,12,24,0.88)',
                  border: '1px solid #ff2ea6',
                  borderRadius: 4,
                  fontFamily: 'var(--font-mono), monospace',
                }}
              >
                <div style={{ fontFamily: 'var(--font-head), sans-serif', fontSize: 10, color: '#ff2ea6' }}>
                  SWING CLUSTER
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, marginTop: 2 }}>
                  {nifty?.trend_state ?? 'BUILDING'}
                </div>
              </div>

              <div
                style={{
                  position: 'absolute',
                  bottom: 62,
                  left: 24,
                  padding: '6px 12px',
                  background: 'rgba(6,12,24,0.88)',
                  border: '1px solid #ffb800',
                  borderRadius: 4,
                  fontFamily: 'var(--font-mono), monospace',
                }}
              >
                <div style={{ fontFamily: 'var(--font-head), sans-serif', fontSize: 10, color: '#ffb800' }}>
                  VWAP VECTOR
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, marginTop: 2 }}>{fmt(nifty?.session_vwap)}</div>
              </div>

              <div
                style={{
                  position: 'absolute',
                  bottom: 62,
                  right: 24,
                  padding: '6px 12px',
                  background: 'rgba(6,12,24,0.88)',
                  border: '1px solid #9d7bff',
                  borderRadius: 4,
                  fontFamily: 'var(--font-mono), monospace',
                }}
              >
                <div style={{ fontFamily: 'var(--font-head), sans-serif', fontSize: 10, color: '#9d7bff' }}>
                  OI MIGRATION FLOW
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, marginTop: 2 }}>ATM ±6 TRACKED</div>
              </div>
            </div>
          </section>

          {/* RIGHT COLUMN */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0 }}>
            <section style={panel}>
              <div style={panelHd}>
                <span>OPTIONS INTELLIGENCE MATRIX</span>
                <span style={{ fontFamily: 'var(--font-mono), monospace', color: '#7f97b4', fontSize: 10 }}>
                  ATM ±100 · CE / PE
                </span>
              </div>
              <div style={{ padding: '8px 10px' }}>
                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    fontFamily: 'var(--font-mono), monospace',
                    fontSize: 11.5,
                  }}
                >
                  <thead>
                    <tr style={{ color: '#7f97b4', borderBottom: '1px solid rgba(0,238,255,0.22)' }}>
                      <th style={{ textAlign: 'left', padding: '4px 0' }}>STRIKE</th>
                      <th style={{ textAlign: 'right', padding: '4px 0' }}>CE OI</th>
                      <th style={{ textAlign: 'right', padding: '4px 0' }}>PE OI</th>
                      <th style={{ textAlign: 'right', padding: '4px 0' }}>IV%</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { label: 'ATM-100', ce: 42, pe: 86, iv: '13.8', atm: false },
                      { label: 'ATM-50', ce: 58, pe: 74, iv: '13.4', atm: false },
                      { label: 'ATM', ce: 88, pe: 92, iv: '13.1', atm: true },
                      { label: 'ATM+50', ce: 96, pe: 48, iv: '13.5', atm: false },
                    ].map((r) => (
                      <tr
                        key={r.label}
                        style={{
                          borderBottom: '1px solid rgba(127,151,180,0.12)',
                          background: r.atm ? 'rgba(0,238,255,0.08)' : 'transparent',
                        }}
                      >
                        <td style={{ padding: '6px 4px', fontWeight: 700, color: '#e2f0ff' }}>{r.label}</td>
                        <td style={{ textAlign: 'right', padding: '6px 4px' }}>
                          <span style={{ color: '#ff4769' }}>—</span>
                          <div style={{ height: 4, background: 'rgba(255,255,255,0.08)', marginTop: 3 }}>
                            <div style={{ height: '100%', width: `${r.ce}%`, background: '#ff4769' }} />
                          </div>
                        </td>
                        <td style={{ textAlign: 'right', padding: '6px 4px' }}>
                          <span style={{ color: '#00ff9d' }}>—</span>
                          <div style={{ height: 4, background: 'rgba(255,255,255,0.08)', marginTop: 3 }}>
                            <div style={{ height: '100%', width: `${r.pe}%`, background: '#00ff9d' }} />
                          </div>
                        </td>
                        <td style={{ textAlign: 'right', color: '#00eeff' }}>{r.iv}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section style={panel}>
              <div style={panelHd}>
                <span>PCR GAUGE &amp; MAX PAIN</span>
                <span style={{ fontFamily: 'var(--font-mono), monospace', color: '#7f97b4', fontSize: 10 }}>
                  POSITIONING
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, padding: 10 }}>
                <div
                  style={{
                    background: 'rgba(5,10,20,0.75)',
                    border: '1px solid rgba(0,238,255,0.16)',
                    borderRadius: 5,
                    padding: 8,
                    textAlign: 'center',
                  }}
                >
                  <div style={{ fontSize: 10, color: '#7f97b4', letterSpacing: '0.08em' }}>PUT-CALL RATIO</div>
                  <div style={{ fontFamily: 'var(--font-mono), monospace', fontSize: 24, fontWeight: 800, color: '#00ff9d', marginTop: 4 }}>
                    —
                  </div>
                  <div style={{ fontSize: 10, color: '#7f97b4' }}>AWAITING SNAPSHOT</div>
                </div>
                <div
                  style={{
                    background: 'rgba(5,10,20,0.75)',
                    border: '1px solid rgba(0,238,255,0.16)',
                    borderRadius: 5,
                    padding: 8,
                    textAlign: 'center',
                  }}
                >
                  <div style={{ fontSize: 10, color: '#7f97b4', letterSpacing: '0.08em' }}>MAX PAIN</div>
                  <div style={{ fontFamily: 'var(--font-mono), monospace', fontSize: 24, fontWeight: 800, color: '#ffb800', marginTop: 4 }}>
                    —
                  </div>
                  <div style={{ fontSize: 10, color: '#7f97b4' }}>STRIKE PIN</div>
                </div>
              </div>
            </section>

            <section style={{ ...panel, flex: 1, minHeight: 0 }}>
              <div style={panelHd}>
                <span>GAMMA EXPOSURE (GEX)</span>
                <span style={{ fontFamily: 'var(--font-mono), monospace', color: '#7f97b4', fontSize: 10 }}>
                  STRIKE PROFILE
                </span>
              </div>
              <div style={{ flex: 1, padding: '8px 10px', minHeight: 0 }}>
                <GexBars />
              </div>
            </section>
          </div>
        </main>

        {/* BOTTOM ROW */}
        <footer style={{ display: 'grid', gridTemplateColumns: '1.05fr 1fr', gap: 10, minHeight: 0 }}>
          <section style={panel}>
            <div style={panelHd}>
              <span>DATA QUALITY &amp; SIGNAL TAPE</span>
              <span style={{ fontFamily: 'var(--font-mono), monospace', color: '#7f97b4', fontSize: 10 }}>
                NEON POSTGRESQL LOGS
              </span>
            </div>
            <div style={{ padding: '6px 12px', fontFamily: 'var(--font-mono), monospace', fontSize: 12, overflow: 'hidden' }}>
              {data.data_quality.length === 0 ? (
                <div style={{ color: '#00ff9d', paddingTop: 18 }}>
                  ✓ No feed gaps or quota alerts logged for {data.session_date_ist}.
                </div>
              ) : (
                data.data_quality.slice(0, 4).map((q, i) => (
                  <div
                    key={i}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '90px 130px 1fr',
                      gap: 10,
                      padding: '4px 0',
                      borderBottom: '1px solid rgba(127,151,180,0.1)',
                    }}
                  >
                    <span style={{ color: q.severity === 'CRITICAL' ? '#ff4769' : '#ffb800', fontWeight: 700 }}>
                      [{q.severity}]
                    </span>
                    <span style={{ color: '#00eeff' }}>{q.component}</span>
                    <span style={{ color: '#dcecff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {q.message}
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>

          <section style={{ ...panel, borderColor: 'rgba(157,123,255,0.45)' }}>
            <div style={panelHd}>
              <span style={{ color: '#9d7bff' }}>AI ANCHOR COMMENTARY // FULL-SESSION MEMORY</span>
              <VoiceAnchorButton text={latestComment?.commentary_text ?? ''} />
            </div>
            <div
              style={{
                padding: '12px 16px',
                fontFamily: 'var(--font-mono), monospace',
                fontSize: 14,
                lineHeight: 1.5,
                color: '#e9f5ff',
              }}
            >
              {latestComment
                ? latestComment.commentary_text
                : 'Awaiting the worker’s first full-session context pass (09:15 IST → current timestamp). Continuous narrative updates comparing price action, VWAP rejections, and OI migration will stream here.'}
            </div>
          </section>
        </footer>
      </div>
    </div>
  );
}
