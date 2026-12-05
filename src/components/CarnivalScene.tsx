// The midnight fairground that sits behind every page: aurora light, a
// stardust/firefly canvas, a string of hanging carnival bulbs and two
// parallax silhouette layers (distant ferris wheel + tent peaks). It is
// fixed, pointer-transparent and painted under the site content, so the
// paper/scrap layers and the wandering eyes still own the foreground.

import { useEffect, useRef } from 'react';

const BULB_COLORS = ['#ffeaa7', '#ff8fab', '#70d6ff', '#c77dff'];

type Mote = {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
  speed: number;
  color: string;
  firefly: boolean;
  orbit: number;
  orbitSpeed: number;
  cx: number;
  cy: number;
};

const STARDust_COLORS = ['255, 234, 167', '255, 143, 171', '112, 214, 255', '199, 125, 255'];

export function CarnivalScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const farRef = useRef<HTMLDivElement>(null);
  const nearRef = useRef<HTMLDivElement>(null);

  /* ---- stardust + fireflies ------------------------------------------- */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let raf = 0;
    let time = 0;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const makeMote = (): Mote => {
      const firefly = Math.random() > 0.72;
      const x = Math.random() * width;
      const y = Math.random() * height;
      return {
        x,
        y,
        r: firefly ? Math.random() * 1.8 + 1.6 : Math.random() * 1.6 + 0.5,
        vx: (Math.random() - 0.5) * (firefly ? 0.22 : 0.12),
        vy: -(Math.random() * 0.24 + 0.05),
        alpha: Math.random() * 0.55 + 0.25,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.9 + 0.4,
        color: STARDust_COLORS[Math.floor(Math.random() * STARDust_COLORS.length)],
        firefly,
        orbit: Math.random() * Math.PI * 2,
        orbitSpeed: (Math.random() - 0.5) * 0.012,
        cx: x,
        cy: y,
      };
    };

    resize();
    const motes = Array.from({ length: 95 }, makeMote);

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, width, height);

      for (const mote of motes) {
        mote.orbit += mote.orbitSpeed;
        if (mote.firefly) {
          mote.cx += mote.vx;
          mote.cy += mote.vy;
          if (mote.cx < -20) mote.cx = width + 20;
          if (mote.cx > width + 20) mote.cx = -20;
          if (mote.cy < -20) mote.cy = height + 20;
          if (mote.cy > height + 20) mote.cy = -20;
          mote.x = mote.cx + Math.cos(mote.orbit) * 16;
          mote.y = mote.cy + Math.sin(mote.orbit * 1.3) * 11;
        } else {
          mote.y += mote.vy;
          mote.x += mote.vx + Math.sin(time * mote.speed + mote.phase) * 0.08;
          if (mote.y < -12) {
            mote.y = height + 12;
            mote.x = Math.random() * width;
          }
          if (mote.x < -12) mote.x = width + 12;
          if (mote.x > width + 12) mote.x = -12;
        }

        const twinkle = 0.55 + 0.45 * Math.sin(time * mote.speed * 1.7 + mote.phase);
        const alpha = mote.alpha * twinkle;
        ctx.beginPath();
        ctx.arc(mote.x, mote.y, mote.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${mote.color}, ${alpha})`;
        ctx.shadowBlur = mote.firefly ? 16 : 8;
        ctx.shadowColor = `rgba(${mote.color}, ${mote.firefly ? 0.85 : 0.5})`;
        ctx.fill();
      }

      ctx.shadowBlur = 0;
      raf = requestAnimationFrame(draw);
    };

    draw();
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  /* ---- pointer parallax + a soft lamp that follows the cursor ---------- */
  useEffect(() => {
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let raf = 0;

    const onMove = (event: PointerEvent) => {
      targetX = event.clientX / window.innerWidth - 0.5;
      targetY = event.clientY / window.innerHeight - 0.5;
      // a warm pool of midway light follows the pointer across the wall
      const glow = glowRef.current;
      if (glow) {
        glow.style.setProperty('--mx', `${event.clientX}px`);
        glow.style.setProperty('--my', `${event.clientY}px`);
      }
    };

    const tick = () => {
      currentX += (targetX - currentX) * 0.05;
      currentY += (targetY - currentY) * 0.05;
      if (farRef.current) {
        farRef.current.style.transform = `translate3d(${currentX * -22}px, ${currentY * -8}px, 0)`;
      }
      if (nearRef.current) {
        nearRef.current.style.transform = `translate3d(${currentX * -44}px, ${currentY * -14}px, 0)`;
      }
      raf = requestAnimationFrame(tick);
    };

    tick();
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  return (
    <div className="carnival-scene" aria-hidden="true">
      <div className="carnival-aurora carnival-aurora-pink" />
      <div className="carnival-aurora carnival-aurora-purple" />
      <div className="carnival-aurora carnival-aurora-cyan" />
      <div className="carnival-glow" ref={glowRef} />
      <canvas className="carnival-stars" ref={canvasRef} />

      {/* two parallax layers: a distant wheel + tents, then a nearer ridge */}
      <div className="carnival-horizon">
        <div className="carnival-skyline skyline-far" ref={farRef}>
          <svg viewBox="0 0 1440 320" preserveAspectRatio="none">
            <g className="ferris" transform="translate(1140 146)">
              <circle r="96" fill="none" stroke="rgba(255, 234, 167, 0.18)" strokeWidth="1.5" />
              <circle r="70" fill="none" stroke="rgba(199, 125, 255, 0.16)" strokeWidth="1" strokeDasharray="4 7" />
              <g className="ferris-spin">
                {Array.from({ length: 12 }, (_, i) => {
                  const angle = (i * Math.PI * 2) / 12;
                  const x = Math.cos(angle) * 96;
                  const y = Math.sin(angle) * 96;
                  return (
                    <g key={i}>
                      <line x1="0" y1="0" x2={x} y2={y} stroke="rgba(255, 234, 167, 0.13)" strokeWidth="1" />
                      <circle cx={x} cy={y} r="5" fill="rgba(255, 234, 167, 0.32)" />
                      <circle cx={x} cy={y} r="1.8" fill="rgba(255, 143, 171, 0.75)" />
                    </g>
                  );
                })}
              </g>
              <circle r="7" fill="rgba(255, 234, 167, 0.3)" />
            </g>
            <path fill="rgba(28, 14, 56, 0.72)" d="M0 320 L0 250 L120 170 L240 250 L240 320 Z" />
            <path fill="rgba(28, 14, 56, 0.6)" d="M300 320 L330 190 L460 120 L590 190 L620 320 Z" />
            <path fill="rgba(28, 14, 56, 0.55)" d="M760 320 L820 165 L950 165 L1010 320 Z" />
            <path fill="rgba(28, 14, 56, 0.5)" d="M1240 320 L1300 200 L1440 200 L1440 320 Z" />
            <g stroke="rgba(255, 234, 167, 0.28)" strokeWidth="1.5" fill="none" strokeLinecap="round">
              <path d="M0 76 Q 240 128 480 76 T 960 76 T 1440 76" />
            </g>
            {Array.from({ length: 15 }, (_, i) => {
              const x = 40 + i * 96;
              const y = 88 + Math.sin((i / 14) * Math.PI * 2) * 20;
              return <circle key={i} cx={x} cy={y} r="2.6" fill="rgba(255, 234, 167, 0.55)" />;
            })}
            <circle cx="330" cy="190" r="4" fill="rgba(255, 143, 171, 0.7)" />
            <circle cx="460" cy="120" r="4" fill="rgba(255, 234, 167, 0.7)" />
            <circle cx="590" cy="190" r="4" fill="rgba(112, 214, 255, 0.7)" />
            <circle cx="820" cy="165" r="4" fill="rgba(199, 125, 255, 0.7)" />
            <circle cx="950" cy="165" r="4" fill="rgba(255, 234, 167, 0.7)" />
          </svg>
        </div>
        <div className="carnival-skyline skyline-near" ref={nearRef}>
          <svg viewBox="0 0 1440 320" preserveAspectRatio="none">
            <path fill="rgba(8, 3, 18, 0.94)" d="M0 320 L0 286 L150 176 L300 286 L300 320 Z" />
            <path fill="rgba(8, 3, 18, 0.9)" d="M340 320 L500 150 L660 320 Z" />
            <path fill="rgba(8, 3, 18, 0.94)" d="M700 320 L700 264 L860 132 L1020 264 L1020 320 Z" />
            <path fill="rgba(8, 3, 18, 0.9)" d="M1100 320 L1250 168 L1400 320 Z" />
            <path fill="rgba(8, 3, 18, 0.98)" d="M0 320 L1440 320 L1440 300 C 1180 272 900 318 640 300 C 400 284 200 312 0 300 Z" />
            {/* tent pennants, a last little sparkle along the rooftops */}
            <g stroke="rgba(255, 234, 167, 0.3)" strokeWidth="1.4" fill="none">
              <path d="M150 176 L122 188 M150 176 L178 188 M500 150 L468 166 M500 150 L532 166 M860 132 L828 150 M860 132 L892 150" />
            </g>
            <g fill="rgba(255, 143, 171, 0.55)">
              <circle cx="122" cy="190" r="2.2" />
              <circle cx="178" cy="190" r="2.2" />
              <circle cx="468" cy="168" r="2.2" />
              <circle cx="532" cy="168" r="2.2" />
              <circle cx="828" cy="152" r="2.2" />
              <circle cx="892" cy="152" r="2.2" />
            </g>
          </svg>
        </div>
      </div>

      {/* hanging bulbs across the very top of the viewport */}
      <div className="garland">
        <span className="garland-wire" />
        {Array.from({ length: 22 }, (_, index) => (
          <span
            key={index}
            className="garland-bulb"
            style={{
              left: `${((index + 0.5) / 22) * 100}%`,
              animationDelay: `${-(index % 7) * 0.32}s`,
              ['--bulb' as string]: BULB_COLORS[index % BULB_COLORS.length],
            } as React.CSSProperties}
          />
        ))}
      </div>

      <div className="carnival-vignette" />
    </div>
  );
}
