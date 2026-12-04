import { useEffect, useLayoutEffect, useRef, useState } from "react";
import DragonTypeSpecimen from "./components/ui/dragon-type-specimen";
import CursorDot from "./CursorDot";
import Particles from "./Particles";
import Preloader from "./Preloader";
import TypeTester from "./TypeTester";
import GetDrakon from "./GetDrakon";
import { playRoar } from "./roarSound";

type ThemeId = "ember" | "onyx" | "emerald";

interface Theme {
  id: ThemeId;
  label: string;
  background: string;
  night: string;
  ink: string;
  dragonColor: string;
  eyeColor: string;
}

const THEMES: Theme[] = [
  {
    id: "ember",
    label: "Ember",
    background: "#de0902",
    night: "#000000",
    ink: "#fdc80f",
    dragonColor: "#000000",
    eyeColor: "#ff2a1a",
  },
  {
    id: "onyx",
    label: "Onyx",
    background: "#0b0a0b",
    night: "#000000",
    ink: "#d9d9d9",
    dragonColor: "#171512",
    eyeColor: "#e8ecf1",
  },
  {
    id: "emerald",
    label: "Emerald",
    background: "#0f3b2c",
    night: "#050807",
    ink: "#e8f0c8",
    dragonColor: "#000000",
    eyeColor: "#9dff3a",
  },
];

const STORAGE_KEY = "drakon-theme";

function readStoredTheme(): ThemeId {
  try {
    const v = window.localStorage.getItem(STORAGE_KEY);
    if (v === "ember" || v === "onyx" || v === "emerald") return v;
  } catch {
    // storage unavailable — fall through to the default
  }
  return "ember";
}

export default function App() {
  const [themeId, setThemeId] = useState<ThemeId>(readStoredTheme);
  const theme = THEMES.find((t) => t.id === themeId) ?? THEMES[0];
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const bookWrapRef = useRef<HTMLDivElement>(null);

  /**
   * Theme switcher — a segmented control (clean-room, inspired by the
   * MIT-licensed Segmented Mode Toggle on 21st.dev: one pill container,
   * a sliding thumb behind the active option). The thumb is measured
   * from the active button's real on-screen box, so it glides exactly
   * onto each option, and re-measures on resize.
   */
  const switcherRef = useRef<HTMLDivElement>(null);
  const pillRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [thumb, setThumb] = useState({ left: 0, width: 0 });

  useLayoutEffect(() => {
    const measure = () => {
      const idx = THEMES.findIndex((t) => t.id === themeId);
      const btn = pillRefs.current[idx];
      if (btn) setThumb({ left: btn.offsetLeft, width: btn.offsetWidth });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (switcherRef.current) ro.observe(switcherRef.current);
    window.addEventListener("resize", measure);
    // Fonts loading can shift pill widths after first paint.
    document.fonts?.ready.then(measure).catch(() => {});
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [themeId]);

  // Arrow keys move between themes, like the segmented controls do.
  const onSwitcherKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const idx = THEMES.findIndex((t) => t.id === themeId);
    const dir = e.key === "ArrowRight" ? 1 : -1;
    const next = THEMES[(idx + dir + THEMES.length) % THEMES.length];
    setThemeId(next.id);
    pillRefs.current[THEMES.indexOf(next)]?.focus();
  };

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, themeId);
    } catch {
      // storage unavailable — the theme still applies for this visit
    }
    document.body.style.background = theme.background;
    document.documentElement.style.background = theme.background;
  }, [themeId, theme.background]);

  useEffect(
    () => () => window.clearTimeout(toastTimer.current),
    [],
  );

  const showNote = (msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2800);
  };

  /**
   * Dragon roar — the component itself opens the jaws on any pointerdown
   * that is not on a [data-ui] element (its own snap: jaw +0.6, lunge +55),
   * so the mouth opening comes from the dragon, not from us. We add only
   * the slight screen shake and the synthesized roar sound. No flash.
   */
  const roar = (e: React.PointerEvent) => {
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    if ((e.target as Element).closest?.("[data-ui]")) return;
    playRoar();
    const el = bookWrapRef.current;
    if (el) {
      el.classList.remove("dt-roar-shake");
      void el.offsetWidth; // restart the animation
      el.classList.add("dt-roar-shake");
      // Clean up so the next click re-triggers cleanly.
      el.addEventListener(
        "animationend",
        () => el.classList.remove("dt-roar-shake"),
        { once: true },
      );
    }
  };

  return (
    <>
      {loading && (
        <Preloader
          night={theme.night}
          ink={theme.ink}
          dragonColor={theme.dragonColor}
          eyeColor={theme.eyeColor}
          onDone={() => setLoading(false)}
        />
      )}
      <CursorDot color={theme.ink} />
      <Particles themeId={themeId} />
      {/* Vignette only — soft dark corners, NO grain anywhere. */}
      <div className="dt-vignette" aria-hidden="true" />
      {/* Fixed sibling of the book — never inside it, so the sticky stage is untouched. */}
      <div
        className="dt-theme-switcher"
        role="group"
        aria-label="Colour theme"
        ref={switcherRef}
        onKeyDown={onSwitcherKeyDown}
      >
        <span
          className="dt-theme-thumb"
          aria-hidden="true"
          style={{ left: thumb.left, width: thumb.width }}
        />
        {THEMES.map((t, i) => (
          <button
            key={t.id}
            type="button"
            data-theme={t.id}
            ref={(el) => {
              pillRefs.current[i] = el;
            }}
            className={
              "dt-theme-pill" + (t.id === themeId ? " dt-theme-pill--active" : "")
            }
            aria-pressed={t.id === themeId}
            onClick={() => setThemeId(t.id)}
          >
            <span className="dt-theme-dot" aria-hidden="true">
              <span style={{ background: t.background }} />
              <span style={{ background: t.ink }} />
            </span>
            {t.label}
          </button>
        ))}
      </div>
      {/* The book. Clicking the dragon roars (mouth + shake + sound). */}
      <div
        ref={bookWrapRef}
        className="dt-book-wrap"
        onPointerDown={roar}
      >
        {/* w-full: centres demos in a flex wrapper that would shrink this to 0px. */}
        <div className="w-full">
          <DragonTypeSpecimen
            hideScrollbar
            title="DRAKON"
            subtitle="TYPEFACE"
            studio="STUDIO WYRM"
            year="2026"
            background={theme.background}
            night={theme.night}
            ink={theme.ink}
            dragonColor={theme.dragonColor}
            eyeColor={theme.eyeColor}
          />
        </div>
      </div>
      <TypeTester ink={theme.ink} night={theme.night} />
      <GetDrakon
        ink={theme.ink}
        night={theme.night}
        onBuy={(name) =>
          showNote(`Demo only — no real purchase. “${name}” is a specimen demo.`)
        }
      />
      <section className="closing-band" style={{ background: theme.night }}>
        <p style={{ color: theme.ink }}>
          Scroll back up and the dragon goes back the way it came.
        </p>
      </section>
      {toast && (
        <div className="dt-toast" role="status">
          {toast}
        </div>
      )}
    </>
  );
}
