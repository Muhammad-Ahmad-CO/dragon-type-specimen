import { useEffect, useState } from "react";
import DrakonWord from "./DrakonWord";

/**
 * Dragon-eye preloader — shown once when the site opens (~1.6s + fade).
 * A dragon eye (slit pupil) opens from closed with a glow in the theme's
 * eye colour, "DRAKON" (real face) fades in under it, then the whole loader
 * fades away and removes itself from the DOM. Skipped entirely on
 * prefers-reduced-motion. A 3s safety timeout guarantees it can never trap
 * the page even if a timer misfires.
 */
export default function Preloader({
  eyeColor,
  night,
  ink,
  onDone,
}: {
  eyeColor: string;
  night: string;
  ink: string;
  onDone: () => void;
}) {
  const [phase, setPhase] = useState<"in" | "out" | "gone">("in");
  const [reduced] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    if (reduced) {
      onDone();
      return;
    }
    const t1 = window.setTimeout(() => setPhase("out"), 1600);
    const t2 = window.setTimeout(() => {
      setPhase("gone");
      onDone();
    }, 2150);
    // Safety: never trap the page.
    const t3 = window.setTimeout(() => {
      setPhase("gone");
      onDone();
    }, 3000);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
    // onDone is stable (App setState wrapper) — run once on mount.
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
      <div
        className="dt-preloader-eye"
        style={{
          filter: `drop-shadow(0 0 16px ${eyeColor}) drop-shadow(0 0 44px ${eyeColor}66)`,
        }}
      >
        <svg viewBox="0 0 200 110" aria-hidden="true">
          <g className="dt-eye-open">
            {/* almond outline */}
            <path
              d="M8 55 Q100 -18 192 55 Q100 128 8 55 Z"
              fill="#0d0d0d"
              stroke={eyeColor}
              strokeWidth="2.5"
            />
            {/* iris */}
            <circle cx="100" cy="55" r="30" fill={eyeColor} opacity="0.92" />
            {/* slit pupil */}
            <ellipse cx="100" cy="55" rx="7" ry="27" fill="#000000" />
            {/* glint */}
            <circle cx="88" cy="42" r="4" fill="#ffffff" opacity="0.85" />
          </g>
        </svg>
      </div>
      <div className="dt-preloader-word">
        <DrakonWord
          text="DRAKON"
          style="bold"
          fill={ink}
          outlineId="dt-pre-word"
        />
      </div>
      <div className="dt-preloader-sub">Dragon Type Specimen</div>
    </div>
  );
}
