/**
 * Institutional Holographic Radar Core (replaces wobbling 3D donut).
 * Crisp concentric calibrated rings, counter-rotating ticks, sweeping radar beam,
 * and radial OI pressure bars — clean, calm, and broadcast-sharp at 60fps.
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

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let t = 0;

    // 48 radial bars around the core representing strike OI pressure
    const bars = Array.from({ length: 48 }, (_, i) => ({
      angle: (i / 48) * Math.PI * 2,
      base: 0.35 + 0.45 * Math.abs(Math.sin(i * 0.42)),
      speed: 0.9 + (i % 5) * 0.25,
      phase: i * 0.35,
      isCall: i % 2 === 0,
    }));

    const render = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = canvas.clientWidth || 1000;
      const ch = canvas.clientHeight || 680;
      const w = (canvas.width = cw * dpr);
      const h = (canvas.height = ch * dpr);
      ctx.clearRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2;
      const R = Math.min(w, h) * 0.37;
      t += 0.01;

      // 1. Deep ambient core glow
      const bgGlow = ctx.createRadialGradient(cx, cy, R * 0.05, cx, cy, R * 1.45);
      bgGlow.addColorStop(0, 'rgba(0, 238, 255, 0.16)');
      bgGlow.addColorStop(0.45, 'rgba(0, 255, 157, 0.05)');
      bgGlow.addColorStop(0.8, 'rgba(157, 123, 255, 0.03)');
      bgGlow.addColorStop(1, 'rgba(4, 7, 13, 0)');
      ctx.fillStyle = bgGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.45, 0, Math.PI * 2);
      ctx.fill();

      // 2. Subtle crosshair axes
      ctx.save();
      ctx.strokeStyle = 'rgba(0, 238, 255, 0.12)';
      ctx.lineWidth = dpr;
      ctx.beginPath();
      ctx.moveTo(cx - R * 1.18, cy);
      ctx.lineTo(cx + R * 1.18, cy);
      ctx.moveTo(cx, cy - R * 1.18);
      ctx.lineTo(cx, cy + R * 1.18);
      ctx.stroke();
      ctx.restore();

      // 3. Concentric static calibration rings
      [0.36, 0.56, 0.78, 1.0].forEach((m, idx) => {
        ctx.save();
        ctx.strokeStyle =
          idx === 3 ? 'rgba(0, 238, 255, 0.34)' : 'rgba(0, 238, 255, 0.16)';
        ctx.lineWidth = idx === 3 ? 1.5 * dpr : dpr;
        if (idx === 1) ctx.setLineDash([4 * dpr, 6 * dpr]);
        ctx.beginPath();
        ctx.arc(cx, cy, R * m, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });

      // 4. Slow rotating outer compass ticks
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.12);
      for (let i = 0; i < 72; i++) {
        const a = (i / 72) * Math.PI * 2;
        const major = i % 6 === 0;
        const r1 = R * (major ? 0.94 : 0.97);
        const r2 = R * 1.03;
        ctx.strokeStyle = major ? 'rgba(0, 238, 255, 0.68)' : 'rgba(0, 238, 255, 0.25)';
        ctx.lineWidth = (major ? 1.8 : 1) * dpr;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
        ctx.stroke();
      }
      ctx.restore();

      // 5. Counter-rotating segmented glowing arcs
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-t * 0.22);
      ctx.lineWidth = 2.6 * dpr;
      const arcs = [
        { s: 0, e: 1.15, c: 'rgba(0, 238, 255, 0.72)' },
        { s: 2.1, e: 3.1, c: 'rgba(255, 46, 166, 0.65)' },
        { s: 4.0, e: 5.2, c: 'rgba(255, 184, 0, 0.68)' },
      ];
      arcs.forEach((a) => {
        ctx.strokeStyle = a.c;
        ctx.beginPath();
        ctx.arc(0, 0, R * 0.86, a.s, a.e);
        ctx.stroke();
      });
      ctx.restore();

      // 6. Soft sweeping radar beam
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.45);
      const sweepGrad = ctx.createRadialGradient(0, 0, R * 0.1, 0, 0, R * 0.96);
      sweepGrad.addColorStop(0, 'rgba(0, 238, 255, 0.0)');
      sweepGrad.addColorStop(1, 'rgba(0, 238, 255, 0.22)');
      ctx.fillStyle = sweepGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, R * 0.96, -0.32, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(0, 238, 255, 0.75)';
      ctx.lineWidth = 1.6 * dpr;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(R * 0.96, 0);
      ctx.stroke();
      ctx.restore();

      // 7. Radial OI pressure equalizer bars
      ctx.save();
      ctx.translate(cx, cy);
      bars.forEach((b) => {
        const pulse = 0.72 + 0.28 * Math.sin(t * b.speed + b.phase);
        const len = R * (0.08 + b.base * 0.18 * pulse);
        const rIn = R * 0.57;
        const rOut = rIn + len;
        ctx.strokeStyle = b.isCall ? 'rgba(0, 255, 157, 0.78)' : 'rgba(255, 71, 105, 0.78)';
        ctx.lineWidth = 3.2 * dpr;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(Math.cos(b.angle) * rIn, Math.sin(b.angle) * rIn);
        ctx.lineTo(Math.cos(b.angle) * rOut, Math.sin(b.angle) * rOut);
        ctx.stroke();
      });
      ctx.restore();

      // 8. Center core ring & pulsing status dot
      const corePulse = 1 + 0.06 * Math.sin(t * 2.4);
      ctx.save();
      ctx.fillStyle = 'rgba(6, 14, 28, 0.92)';
      ctx.strokeStyle = '#00eeff';
      ctx.lineWidth = 2 * dpr;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(0, 255, 157, 0.5)';
      ctx.lineWidth = 1.5 * dpr;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.22 * corePulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Center core readout text
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#00eeff';
      ctx.font = `700 ${Math.round(R * 0.06)}px Orbitron, sans-serif`;
      ctx.fillText('RHINO CORE', cx, cy - R * 0.05);
      ctx.fillStyle = '#eef6ff';
      ctx.font = `800 ${Math.round(R * 0.072)}px "JetBrains Mono", monospace`;
      ctx.fillText('ACTIVE', cx, cy + R * 0.035);
      ctx.fillStyle = '#00ff9d';
      ctx.font = `600 ${Math.round(R * 0.042)}px "JetBrains Mono", monospace`;
      ctx.fillText('09:15 → NOW', cx, cy + R * 0.11);
      ctx.restore();

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div style={{ flex: 1, position: 'relative', minHeight: 0, overflow: 'hidden' }}>
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />

      {/* Clean symmetrical corner callout leader lines */}
      <svg
        viewBox="0 0 1000 700"
        preserveAspectRatio="none"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
      >
        <polyline points="200,66 300,66 378,195" fill="none" stroke="#00eeff" strokeWidth="1.4" opacity="0.75" />
        <circle cx="378" cy="195" r="4" fill="#00eeff" />

        <polyline points="800,66 700,66 622,195" fill="none" stroke="#ff2ea6" strokeWidth="1.4" opacity="0.75" />
        <circle cx="622" cy="195" r="4" fill="#ff2ea6" />

        <polyline points="200,624 300,624 378,505" fill="none" stroke="#ffb800" strokeWidth="1.4" opacity="0.75" />
        <circle cx="378" cy="505" r="4" fill="#ffb800" />

        <polyline points="800,624 700,624 622,505" fill="none" stroke="#9d7bff" strokeWidth="1.4" opacity="0.75" />
        <circle cx="622" cy="505" r="4" fill="#9d7bff" />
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
