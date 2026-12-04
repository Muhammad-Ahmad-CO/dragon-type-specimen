import { useEffect, useRef } from "react";

/**
 * Ambient particles — a lightweight fixed canvas floating above the book
 * (z 30, pointer-events: none, never blocks clicks). The particles change
 * with the theme and recolour instantly on a theme switch:
 *   Ember   — warm embers rising, flickering orange/yellow
 *   Onyx    — silver dust drifting slowly, twinkling
 *   Emerald — fireflies wandering with a soft green glow
 * Subtle density on purpose. Off entirely on prefers-reduced-motion.
 */

type ThemeId = "ember" | "onyx" | "emerald";

interface P {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  a: number;
  tw: number;
  ph: number;
  c: string;
}

const PALETTES: Record<ThemeId, string[]> = {
  ember: ["#ffb347", "#ff7a1a", "#fdc80f", "#ff5a1a"],
  onyx: ["#d9d9d9", "#ffffff", "#b8c4d0"],
  emerald: ["#9dff3a", "#c8f7a0", "#e8f0c8"],
};

export default function Particles({
  themeId,
}: {
  themeId: ThemeId;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const themeRef = useRef(themeId);
  themeRef.current = themeId;

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    let disposed = false;
    let W = 0;
    let H = 0;
    let parts: P[] = [];

    const spawn = (anywhere: boolean): P => {
      const id = themeRef.current;
      const palette = PALETTES[id];
      const phone = W < 600;
      return {
        x: Math.random() * W,
        y: anywhere ? Math.random() * H : H + 10 + Math.random() * 40,
        r:
          id === "emerald"
            ? 1.4 + Math.random() * 1.8
            : 0.8 + Math.random() * (phone ? 1.4 : 1.9),
        vy:
          id === "ember"
            ? -(0.25 + Math.random() * 0.55)
            : id === "onyx"
              ? -(0.04 + Math.random() * 0.12)
              : -(0.08 + Math.random() * 0.16),
        vx: (Math.random() - 0.5) * (id === "ember" ? 0.25 : 0.16),
        a: 0.18 + Math.random() * 0.4,
        tw: 0.4 + Math.random() * 1.6,
        ph: Math.random() * Math.PI * 2,
        c: palette[Math.floor(Math.random() * palette.length)],
      };
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      canvas.style.width = W + "px";
      canvas.style.height = H + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = W < 600 ? 26 : 44;
      parts = Array.from({ length: n }, () => spawn(true));
    };
    resize();
    window.addEventListener("resize", resize);

    let t = 0;
    const tick = () => {
      if (disposed) return;
      raf = requestAnimationFrame(tick);
      t += 0.016;
      const id = themeRef.current;
      ctx.clearRect(0, 0, W, H);
      for (const p of parts) {
        // Recolour instantly on theme change: keep position, swap palette.
        p.y += p.vy;
        p.x += p.vx + Math.sin(t * p.tw + p.ph) * 0.18;
        if (p.y < -12 || p.x < -12 || p.x > W + 12) {
          Object.assign(p, spawn(false));
        }
        const flick =
          id === "ember"
            ? 0.65 + 0.35 * Math.sin(t * 7 * p.tw + p.ph)
            : 0.6 + 0.4 * Math.sin(t * p.tw + p.ph);
        const alpha = Math.max(0.05, Math.min(0.75, p.a * flick));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.c;
        if (id === "emerald") {
          ctx.shadowColor = p.c;
          ctx.shadowBlur = 10;
        } else {
          ctx.shadowBlur = 0;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
    };
    raf = requestAnimationFrame(tick);

    // Recolour all particles the moment the theme prop changes.
    const recolour = () => {
      const palette = PALETTES[themeRef.current];
      for (const p of parts)
        p.c = palette[Math.floor(Math.random() * palette.length)];
    };
    const iv = window.setInterval(recolour, 400);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.clearInterval(iv);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="dt-particles-canvas"
      aria-hidden="true"
    />
  );
}
