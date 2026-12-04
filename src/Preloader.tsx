import { useEffect, useRef, useState } from "react";
import DragonTypeSpecimen from "./components/ui/dragon-type-specimen";

/**
 * Real-dragon-eye preloader — the eye is the book's OWN page-two eye, not a
 * drawing of one. A second, progress-controlled instance of
 * DragonTypeSpecimen is mounted inside the loader and driven across the eye
 * page (chapter 1, "The eye"): the WebGL panel of folded skin with two
 * molten slits, rendered by the component's own drawEye with the theme's
 * eyeColour. The component's own clock opens the slits (open =
 * smooth(0.22, 0.5, t) * (1 - smooth(0.68, 0.84, t))), so driving progress
 * shut -> open -> shut opens and closes the real eye.
 *
 * Progress keyframes (t = p*7 - 1 is the eye page's local clock):
 *   EYE_START (t=0.22): panel revealed, slits shut
 *   EYE_OPEN  (t=0.50): slits fully open
 *   EYE_SHUT  (t=0.84): slits shut again, panel still ~85% revealed
 * Timeline: open 0.75s, hold 0.35s, close 0.5s, fade out 0.4s (~2s total).
 * The loader instance paints on the theme's night colour (background={night})
 * so the eye glows on black. The DRAKON word is the eye page's own — its
 * letters are set across the panel in the real face, so no extra word is
 * overlaid. Skipped entirely on prefers-reduced-motion; a 3s safety timeout
 * guarantees it can never trap the page.
 */

// Eye-page local clock t = p * 7 - 1 (see dragon-type-specimen.tsx).
const EYE_START = (1 + 0.22) / 7;
const EYE_OPEN = (1 + 0.5) / 7;
const EYE_SHUT = (1 + 0.84) / 7;

const OPEN_MS = 750;
const HOLD_MS = 350;
const CLOSE_MS = 500;
const FADE_MS = 400;

function easeInOut(t: number) {
  const x = t <= 0 ? 0 : t >= 1 ? 1 : t;
  return x * x * (3 - 2 * x);
}

function progressAt(elapsed: number): number {
  if (elapsed <= OPEN_MS)
    return EYE_START + (EYE_OPEN - EYE_START) * easeInOut(elapsed / OPEN_MS);
  if (elapsed <= OPEN_MS + HOLD_MS) return EYE_OPEN;
  if (elapsed <= OPEN_MS + HOLD_MS + CLOSE_MS)
    return (
      EYE_OPEN +
      (EYE_SHUT - EYE_OPEN) *
        easeInOut((elapsed - OPEN_MS - HOLD_MS) / CLOSE_MS)
    );
  return EYE_SHUT;
}

export default function Preloader({
  night,
  ink,
  dragonColor,
  eyeColor,
  onDone,
}: {
  night: string;
  ink: string;
  dragonColor: string;
  eyeColor: string;
  onDone: () => void;
}) {
  const [phase, setPhase] = useState<"in" | "out" | "gone">("in");
  const [progress, setProgress] = useState(EYE_START);
  const [reduced] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const doneRef = useRef(false);
  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setPhase("gone");
    onDone();
  };

  useEffect(() => {
    if (reduced) {
      finish();
      return;
    }
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const el = now - t0;
      setProgress(progressAt(el));
      if (el >= OPEN_MS + HOLD_MS + CLOSE_MS) setPhase("out");
      if (el >= OPEN_MS + HOLD_MS + CLOSE_MS + FADE_MS) {
        finish();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    // Safety: never trap the page.
    const safety = window.setTimeout(finish, 3000);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(safety);
    };
    // finish/onDone are stable for the loader's lifetime — run once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (reduced || phase === "gone") return null;

  return (
    <div
      className={
        "dt-preloader" + (phase === "out" ? " dt-preloader--out" : "")
      }
      style={{ background: night }}
      role="status"
      aria-label="Loading DRAKON"
    >
      <div className="dt-preloader-stage" aria-hidden="true">
        <DragonTypeSpecimen
          progress={progress}
          height="100svh"
          title="DRAKON"
          subtitle="TYPEFACE"
          studio="STUDIO WYRM"
          year="2026"
          background={night}
          night={night}
          ink={ink}
          dragonColor={dragonColor}
          eyeColor={eyeColor}
          hint={false}
        />
      </div>
    </div>
  );
}
