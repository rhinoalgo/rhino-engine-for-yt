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

/**
 * Horizontal 3D Gyro-Torus with Live-Tracking SVG Callout Anchors.
 * Properly oriented on the XZ plane (lying flat like a command-center radar ring)
 * with smooth Y-axis rotation and gentle X-axis camera tilt.
 */
function TorusHero({
  orText,
  swingText,
  vwapText,
  oiText,
}: {
  orText: string;
  swingText: string;
  vwapText: string;
  oiText: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lineRefs = useRef<Array<SVGPolylineElement | null>>([null, null, null, null]);
  const dotRefs = useRef<Array<SVGCircleElement | null>>([null, null, null, null]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let angle = 0;

    // Build particles on a proper HORIZONTAL torus (XZ plane, height on Y)
    const particles: Array<{ u: number; v: number; color: string; size: number; pulse: number }> = [];
    const uSteps = 84;
    const vSteps = 26;
    for (let i = 0; i < uSteps; i++) {
      for (let j = 0; j < vSteps; j++) {
        const u = (i / uSteps) * Math.PI * 2;
        const v = (j / vSteps) * Math.PI * 2;
        const band = Math.sin(u * 5 + v * 2);
        const color =
          band > 0.55 ? '#00eeff' : band > 0.12 ? '#00ff9d' : band > -0.35 ? '#9d7bff' : '#ffb800';
        particles.push({
          u,
          v,
          color,
          size: band > 0.7 ? 2.0 : 1.15,
          pulse: Math.random() * Math.PI * 2,
        });
      }
    }

    // Fixed anchor angles around the torus ring for live callout tracking
    const anchorDef = [
      { u: Math.PI * 1.15, v: 0.4, bx: 195, by: 68 },  // Top-left: Opening Range
      { u: Math.PI * 1.85, v: 0.3, bx: 805, by: 68 },  // Top-right: Swing Cluster
      { u: Math.PI * 0.85, v: -0.4, bx: 195, by: 618 }, // Bottom-left: VWAP Vector
      { u: Math.PI * 0.15, v: -0.3, bx: 805, by: 618 }, // Bottom-right: OI Migration
    ];

    const projectPoint = (
      x: number,
      y: number,
      z: number,
      cosA: number,
      sinA: number,
      cosT: number,
      sinT: number,
      cx: number,
      cy: number,
      scale: number
    ) => {
      // Spin around Y axis (horizontal turntable rotation)
      const rx = x * cosA - z * sinA;
      const rz = x * sinA + z * cosA;
      // Gentle camera pitch tilt on X axis
      const ry = y * cosT - rz * sinT;
      const rz2 = y * sinT + rz * cosT;
      const persp = 4.2 / (4.2 - rz2 * 0.75);
      return {
        sx: cx + rx * scale * persp,
        sy: cy + ry * scale * persp,
        depth: rz2,
        persp,
      };
    };

    const render = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = canvas.clientWidth || 1000;
      const ch = canvas.clientHeight || 680;
      const w = (canvas.width = cw * dpr);
      const h = (canvas.height = ch * dpr);
      ctx.clearRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2;
      const scale = Math.min(w, h) * 0.285;
      const R = 1.38;
      const r = 0.36;

      angle += 0.0032; // Smooth, calm broadcast speed
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const tilt = 0.44; // ~25 deg camera look-down angle
      const cosT = Math.cos(tilt);
      const sinT = Math.sin(tilt);

      // Ambient center core glow
      const glow = ctx.createRadialGradient(cx, cy, scale * 0.15, cx, cy, scale * 1.9);
      glow.addColorStop(0, 'rgba(0, 238, 255, 0.20)');
      glow.addColorStop(0.45, 'rgba(0, 255, 157, 0.06)');
      glow.addColorStop(0.72, 'rgba(157, 123, 255, 0.06)');
      glow.addColorStop(1, 'rgba(4, 7, 13, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, scale * 1.9, 0, Math.PI * 2);
      ctx.fill();

      // Subtle concentric radar grid rings on XZ plane
      [0.65, 1.38, 1.95].forEach((rad, idx) => {
        ctx.save();
        ctx.strokeStyle =
          idx === 1 ? 'rgba(0, 238, 255, 0.24)' : 'rgba(0, 238, 255, 0.11)';
        ctx.lineWidth = Math.max(1, w * 0.0012);
        if (idx === 2) ctx.setLineDash([6 * dpr, 8 * dpr]);
        ctx.beginPath();
        for (let t = 0; t <= 96; t++) {
          const u = (t / 96) * Math.PI * 2;
          const p = projectPoint(Math.cos(u) * rad, 0, Math.sin(u) * rad, cosA, sinA, cosT, sinT, cx, cy, scale);
          if (t === 0) ctx.moveTo(p.sx, p.sy);
          else ctx.lineTo(p.sx, p.sy);
        }
        ctx.stroke();
        ctx.restore();
      });

      // Project & depth-sort horizontal torus particles
      const projected = particles.map((pt) => {
        const wave = 1 + 0.04 * Math.sin(pt.u * 6 + angle * 4 + pt.pulse);
        const x = (R + r * wave * Math.cos(pt.v)) * Math.cos(pt.u);
        const z = (R + r * wave * Math.cos(pt.v)) * Math.sin(pt.u);
        const y = r * wave * Math.sin(pt.v);
        const p = projectPoint(x, y, z, cosA, sinA, cosT, sinT, cx, cy, scale);
        const alpha = Math.max(0.16, Math.min(0.95, (p.depth + 1.8) / 3.1));
        const twinkle = 0.85 + 0.25 * Math.sin(angle * 4 + pt.pulse);
        return {
          sx: p.sx,
          sy: p.sy,
          depth: p.depth,
          radius: pt.size * p.persp * twinkle * (w / 900),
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

      // Update live SVG leader lines attached directly to rotating torus anchor points
      anchorDef.forEach((a, i) => {
        const x = (R + r * Math.cos(a.v)) * Math.cos(a.u);
        const z = (R + r * Math.cos(a.v)) * Math.sin(a.u);
        const y = r * Math.sin(a.v);
        const p = projectPoint(x, y, z, cosA, sinA, cosT, sinT, cx, cy, scale);
        const vx = (p.sx / w) * 1000;
        const vy = (p.sy / h) * 700;
        const elbowX = a.bx < 500 ? a.bx + 70 : a.bx - 70;
        lineRefs.current[i]?.setAttribute('points', `${a.bx},${a.by} ${elbowX},${a.by} ${vx.toFixed(1)},${vy.toFixed(1)}`);
        dotRefs.current[i]?.setAttribute('cx', vx.toFixed(1));
        dotRefs.current[i]?.setAttribute('cy', vy.toFixed(1));
      });

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div style={{ flex: 1, position: 'relative', minHeight: 0, overflow: 'hidden' }}>
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />

      {/* Live-tracking SVG leader lines */}
      <svg
        viewBox="0 0 1000 700"
        preserveAspectRatio="none"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
      >
        {[
          { color: '#00eeff' },
          { color: '#ff2ea6' },
          { color: '#ffb800' },
          { color: '#9d7bff' },
        ].map((cfg, i) => (
          <g key={cfg.color}>
            <polyline
              ref={(el) => {
                lineRefs.current[i] = el;
              }}
              fill="none"
              stroke={cfg.color}
              strokeWidth="1.4"
              strokeOpacity="0.82"
            />
            <circle
              ref={(el) => {
                dotRefs.current[i] = el;
              }}
              r="4.2"
              fill={cfg.color}
            />
          </g>
        ))}
      </svg>

      {/* Fixed crisp HUD Callout Badges */}
      <div
        style={{
          position: 'absolute',
          top: 24,
          left: 20,
          padding: '6px 12px',
          background: 'rgba(6,12,24,0.9)',
          border: '1px solid #00eeff',
          borderRadius: 4,
          fontFamily: 'var(--font-mono), monospace',
          minWidth: 175,
        }}
      >
        <div style={{ fontFamily: 'var(--font-head), sans-serif', fontSize: 10, color: '#00eeff' }}>
          OPENING RANGE NODE
        </div>
        <div style={{ fontSize: 13, fontWeight: 700, marginTop: 2 }}>{orText}</div>
      </div>

      <div
        style={{
          position: 'absolute',
          top: 24,
          right: 20,
          padding: '6px 12px',
          background: 'rgba(6,12,24,0.9)',
          border: '1px solid #ff2ea6',
          borderRadius: 4,
          fontFamily: 'var(--font-mono), monospace',
          minWidth: 175,
        }}
      >
        <div style={{ fontFamily: 'var(--font-head), sans-serif', fontSize: 10, color: '#ff2ea6' }}>
          SWING CLUSTER
        </div>
        <div style={{ fontSize: 13, fontWeight: 700, marginTop: 2 }}>{swingText}</div>
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: 42,
          left: 20,
          padding: '6px 12px',
          background: 'rgba(6,12,24,0.9)',
          border: '1px solid #ffb800',
          borderRadius: 4,
          fontFamily: 'var(--font-mono), monospace',
          minWidth: 175,
        }}
      >
        <div style={{ fontFamily: 'var(--font-head), sans-serif', fontSize: 10, color: '#ffb800' }}>
          VWAP VECTOR
        </div>
        <div style={{ fontSize: 13, fontWeight: 700, marginTop: 2 }}>{vwapText}</div>
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: 42,
          right: 20,
          padding: '6px 12px',
          background: 'rgba(6,12,24,0.9)',
          border: '1px solid #9d7bff',
          borderRadius: 4,
          fontFamily: 'var(--font-mono), monospace',
          minWidth: 175,
        }}
      >
        <div style={{ fontFamily: 'var(--font-head), sans-serif', fontSize: 10, color: '#9d7bff' }}>
          OI MIGRATION FLOW
        </div>
        <div style={{ fontSize: 13, fontWeight: 700, marginTop: 2 }}>{oiText}</div>
      </div>
    </div>
  );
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
    <svg viewBox="0 0 380 112" style={{ width: '100%', height: '100%', display: 'block' }}>
      <line x1="12" y1="54" x2="368" y2="54" stroke="rgba(0,238,255,0.35)" strokeWidth="1" />
      {rows.map((r, i) => {
        const x = 24 + i * 50;
        const h = Math.abs(r.val) * 0.44;
        const pos = r.val >= 0;
        return (
          <g key={r.strike}>
            <rect
              x={x}
              y={pos ? 54 - h : 54}
              width="28"
              height={h}
              fill={pos ? 'rgba(0,255,157,0.85)' : 'rgba(255,71,105,0.85)'}
              rx="2"
            />
            <text
              x={x + 14}
              y="106"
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
    background: 'rgba(8, 15, 28, 0.86)',
    border: '1px solid rgba(0, 238, 255, 0.25)',
    borderRadius: 6,
    boxShadow: 'inset 0 0 18px rgba(0, 238, 255, 0.04), 0 8px 24px rgba(0,0,0,0.45)',
    backdropFilter: 'blur(10px)',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
  };

  const panelHd: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '5px 11px',
    borderBottom: '1px solid rgba(0, 238, 255, 0.18)',
    background: 'rgba(0, 238, 255, 0.045)',
    fontFamily: 'var(--font-head), sans-serif',
    fontSize: 10.5,
    fontWeight: 700,
    letterSpacing: '0.12em',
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
          padding: '10px 12px',
          display: 'grid',
          gridTemplateRows: '88px 1fr 156px',
          gap: 10,
          position: 'relative',
          background:
            'linear-gradient(rgba(0,238,255,0.028) 1px, transparent 1px), linear-gradient(90deg, rgba(0,238,255,0.028) 1px, transparent 1px), radial-gradient(circle at 50% 50%, rgba(12,26,48,0.52), #04070d 74%)',
          backgroundSize: '40px 40px, 40px 40px, 100% 100%',
        }}
      >
        {/* TOP BAR */}
        <header style={{ display: 'grid', gridTemplateRows: '44px 38px', gap: 6 }}>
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
                  width: 28,
                  height: 28,
                  borderRadius: 5,
                  border: '1px solid #00eeff',
                  display: 'grid',
                  placeItems: 'center',
                  fontFamily: 'var(--font-head), sans-serif',
                  fontWeight: 900,
                  color: '#00eeff',
                  boxShadow: '0 0 12px rgba(0,238,255,0.35)',
                }}
              >
                R
              </div>
              <div
                style={{
                  fontFamily: 'var(--font-head), sans-serif',
                  fontSize: 18,
                  fontWeight: 800,
                  letterSpacing: '0.1em',
                  color: '#fff',
                }}
              >
                RHINO ALGO <span style={{ color: '#00eeff' }}>//</span> FULL-SESSION MARKET INTELLIGENCE ENGINE
              </div>
              <div
                style={{
                  padding: '2px 10px',
                  borderRadius: 999,
                  border: '1px solid rgba(255,46,166,0.7)',
                  background: 'rgba(255,46,166,0.16)',
                  fontFamily: 'var(--font-mono), monospace',
                  fontSize: 10.5,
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
                  fontSize: 16,
                  fontWeight: 700,
                  color: '#00eeff',
                  textShadow: '0 0 10px rgba(0,238,255,0.45)',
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
              fontSize: 12.5,
            }}
          >
            <div style={{ display: 'flex', gap: 36 }}>
              <span>
                <strong style={{ fontFamily: 'var(--font-head), sans-serif', color: '#bcd4f0' }}>NIFTY 50</strong>{' '}
                <strong style={{ fontSize: 17, color: '#00ff9d' }}>{fmt(nifty?.close_price ?? nifty?.open_price)}</strong>{' '}
                <span style={{ color: '#7f97b4', fontSize: 11 }}>
                  VWAP <b style={{ color: '#eef6ff' }}>{fmt(nifty?.session_vwap)}</b> · H{' '}
                  <b style={{ color: '#00ff9d' }}>{fmt(nifty?.running_high)}</b> / L{' '}
                  <b style={{ color: '#ff4769' }}>{fmt(nifty?.running_low)}</b>
                </span>
              </span>
              <span>
                <strong style={{ fontFamily: 'var(--font-head), sans-serif', color: '#bcd4f0' }}>BANKNIFTY</strong>{' '}
                <strong style={{ fontSize: 17, color: '#00ff9d' }}>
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
        <main style={{ display: 'grid', gridTemplateColumns: '410px 1fr 455px', gap: 10, minHeight: 0 }}>
          {/* LEFT COLUMN */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0 }}>
            <section style={panel}>
              <div style={panelHd}>
                <span>SESSION METRICS // NIFTY</span>
                <span style={{ fontFamily: 'var(--font-mono), monospace', color: '#00ff9d', fontSize: 10 }}>
                  {nifty?.trend_state ?? 'STANDBY'}
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7, padding: 9 }}>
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
                      padding: '7px 9px',
                    }}
                  >
                    <div style={{ fontSize: 9.5, color: '#7f97b4', letterSpacing: '0.09em' }}>{m.label}</div>
                    <div
                      style={{
                        fontFamily: 'var(--font-mono), monospace',
                        fontSize: 19,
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

            {/* VOLUME PROFILE & ORDER FLOW MATRIX */}
            <section style={panel}>
              <div style={panelHd}>
                <span>VOLUME &amp; ORDER FLOW MATRIX</span>
                <span style={{ fontFamily: 'var(--font-mono), monospace', color: '#ffb800', fontSize: 10 }}>
                  INTRADAY
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, padding: 9 }}>
                {[
                  { k: 'BUY VOL', v: '—', c: '#00ff9d' },
                  { k: 'SELL VOL', v: '—', c: '#ff4769' },
                  { k: 'VOL DELTA', v: '—', c: '#00eeff' },
                  { k: 'REL VOL', v: '—', c: '#ffb800' },
                  { k: 'VWAP DIST', v: '—', c: '#9d7bff' },
                  { k: 'CVD BIAS', v: '—', c: '#eef6ff' },
                ].map((item) => (
                  <div
                    key={item.k}
                    style={{
                      background: 'rgba(5,10,20,0.75)',
                      border: '1px solid rgba(0,238,255,0.14)',
                      borderRadius: 4,
                      padding: '6px 8px',
                    }}
                  >
                    <div style={{ fontSize: 9, color: '#7f97b4', letterSpacing: '0.08em' }}>{item.k}</div>
                    <div style={{ fontFamily: 'var(--font-mono), monospace', fontSize: 14, fontWeight: 700, color: item.c, marginTop: 2 }}>
                      {item.v}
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
                  padding: 9,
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
                      padding: 7,
                      display: 'flex',
                      flexDirection: 'column',
                      minHeight: 0,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ fontFamily: 'var(--font-head), sans-serif', fontSize: 10.5, fontWeight: 700 }}>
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

          {/* CENTER HERO: HORIZONTAL 3D GYRO-TORUS */}
          <section style={{ ...panel, borderColor: 'rgba(0,238,255,0.42)' }}>
            <div style={panelHd}>
              <span>FULL-SESSION 3D MARKET MEMORY RECONSTRUCTION</span>
              <span style={{ fontFamily: 'var(--font-mono), monospace', color: '#7f97b4', fontSize: 10 }}>
                09:15 → NOW · GYRO-MANIFOLD
              </span>
            </div>
            <TorusHero
              orText={`${fmt(nifty?.running_low, 0)} → ${fmt(nifty?.running_high, 0)}`}
              swingText={nifty?.trend_state ?? 'BUILDING'}
              vwapText={fmt(nifty?.session_vwap)}
              oiText="ATM ±6 TRACKED"
            />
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
              <div style={{ padding: '7px 10px' }}>
                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    fontFamily: 'var(--font-mono), monospace',
                    fontSize: 11,
                  }}
                >
                  <thead>
                    <tr style={{ color: '#7f97b4', borderBottom: '1px solid rgba(0,238,255,0.22)' }}>
                      <th style={{ textAlign: 'left', padding: '4px 0' }}>STRIKE</th>
                      <th style={{ textAlign: 'right', padding: '4px 4px' }}>CE OI</th>
                      <th style={{ textAlign: 'right', padding: '4px 4px' }}>PE OI</th>
                      <th style={{ textAlign: 'right', padding: '4px 4px' }}>IV%</th>
                      <th style={{ textAlign: 'right', padding: '4px 0' }}>Δ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { label: 'ATM-100', ce: 42, pe: 86, iv: '13.8', d: '0.68', atm: false },
                      { label: 'ATM-50', ce: 58, pe: 74, iv: '13.4', d: '0.58', atm: false },
                      { label: 'ATM', ce: 88, pe: 92, iv: '13.1', d: '0.50', atm: true },
                      { label: 'ATM+50', ce: 96, pe: 48, iv: '13.5', d: '0.41', atm: false },
                      { label: 'ATM+100', ce: 80, pe: 34, iv: '14.0', d: '0.32', atm: false },
                    ].map((r) => (
                      <tr
                        key={r.label}
                        style={{
                          borderBottom: '1px solid rgba(127,151,180,0.12)',
                          background: r.atm ? 'rgba(0,238,255,0.08)' : 'transparent',
                        }}
                      >
                        <td style={{ padding: '5px 2px', fontWeight: 700, color: '#e2f0ff' }}>{r.label}</td>
                        <td style={{ textAlign: 'right', padding: '5px 4px' }}>
                          <span style={{ color: '#ff4769' }}>—</span>
                          <div style={{ height: 4, background: 'rgba(255,255,255,0.08)', marginTop: 2 }}>
                            <div style={{ height: '100%', width: `${r.ce}%`, background: '#ff4769' }} />
                          </div>
                        </td>
                        <td style={{ textAlign: 'right', padding: '5px 4px' }}>
                          <span style={{ color: '#00ff9d' }}>—</span>
                          <div style={{ height: 4, background: 'rgba(255,255,255,0.08)', marginTop: 2 }}>
                            <div style={{ height: '100%', width: `${r.pe}%`, background: '#00ff9d' }} />
                          </div>
                        </td>
                        <td style={{ textAlign: 'right', color: '#00eeff' }}>{r.iv}</td>
                        <td style={{ textAlign: 'right', color: '#9d7bff' }}>{r.d}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* OI BUILDUP & POSITIONING */}
            <section style={panel}>
              <div style={panelHd}>
                <span>OI BUILDUP &amp; POSITIONING</span>
                <span style={{ fontFamily: 'var(--font-mono), monospace', color: '#7f97b4', fontSize: 10 }}>
                  PCR · MAX PAIN · SKEW
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, padding: 9 }}>
                {[
                  { k: 'PCR RATIO', v: '—', c: '#00ff9d' },
                  { k: 'MAX PAIN', v: '—', c: '#ffb800' },
                  { k: 'IV SKEW', v: '—', c: '#00eeff' },
                  { k: 'CE CHG OI', v: '—', c: '#ff4769' },
                  { k: 'PE CHG OI', v: '—', c: '#00ff9d' },
                  { k: 'OI BIAS', v: '—', c: '#9d7bff' },
                ].map((item) => (
                  <div
                    key={item.k}
                    style={{
                      background: 'rgba(5,10,20,0.75)',
                      border: '1px solid rgba(0,238,255,0.14)',
                      borderRadius: 4,
                      padding: '6px 8px',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: 9, color: '#7f97b4', letterSpacing: '0.07em' }}>{item.k}</div>
                    <div style={{ fontFamily: 'var(--font-mono), monospace', fontSize: 15, fontWeight: 800, color: item.c, marginTop: 2 }}>
                      {item.v}
                    </div>
                  </div>
                ))}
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
                fontSize: 13.5,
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
