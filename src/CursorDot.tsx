import { useEffect, useRef } from "react";

/**
 * Custom cursor — a small ink dot in the active theme's ink colour, with a
 * thin ring around it. Desktop/laptop only (fine pointers); hidden entirely
 * on touch devices and on prefers-reduced-motion. Never blocks clicks
 * (pointer-events: none) and sits above everything visual (z 11000).
 * The dot follows fast, the ring lags behind; both grow a little over
 * anything clickable. Over text inputs the native text cursor is restored
 * and the dot fades out.
 */
export default function CursorDot({ color }: { color: string }) {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (!fine || reduced) return;
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;
    document.documentElement.classList.add("dt-has-cursor");
    let tx = -100;
    let ty = -100;
    let x = -100;
    let y = -100;
    let rx = -100;
    let ry = -100;
    let visible = false;
    let hovering = false;
    let overInput = false;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      if (!visible) {
        visible = true;
        x = tx;
        y = ty;
        rx = tx;
        ry = ty;
      }
    };
    const onOver = (e: MouseEvent) => {
      const t = e.target as Element | null;
      overInput = !!t?.closest("input, textarea, select");
      hovering = !!t?.closest(
        "a, button, [role='button'], [data-ui], input, select, textarea, label",
      );
    };
    const loop = () => {
      x += (tx - x) * 0.55;
      y += (ty - y) * 0.55;
      rx += (tx - rx) * 0.16;
      ry += (ty - ry) * 0.16;
      const show = visible && !overInput;
      const s = hovering && !overInput ? 1.7 : 1;
      dot.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${s})`;
      dot.style.opacity = show ? "1" : "0";
      ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%) scale(${hovering && !overInput ? 1.9 : 1})`;
      ring.style.opacity = show ? "1" : "0";
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("mouseover", onOver, { passive: true });
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("mouseover", onOver);
      document.documentElement.classList.remove("dt-has-cursor");
    };
  }, []);

  return (
    <>
      <div
        ref={dotRef}
        className="dt-cursor-dot"
        style={{ background: color }}
        aria-hidden="true"
      />
      <div
        ref={ringRef}
        className="dt-cursor-ring"
        style={{ borderColor: color }}
        aria-hidden="true"
      />
    </>
  );
}
