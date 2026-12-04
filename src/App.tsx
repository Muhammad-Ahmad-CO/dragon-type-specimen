import { useEffect, useRef, useState } from "react";
import DragonTypeSpecimen from "./components/ui/dragon-type-specimen";
import SpiderOverlay from "./SpiderOverlay";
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
const SPIDER_KEY = "drakon-spider";

function readStoredSpider(): boolean {
  try {
    const v = window.localStorage.getItem(SPIDER_KEY);
    if (v === "off") return false;
    if (v === "on") return true;
  } catch {
    // storage unavailable — fall through to the default
  }
  return true;
}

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
  const [spiderOn, setSpiderOn] = useState<boolean>(readStoredSpider);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const bookWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(SPIDER_KEY, spiderOn ? "on" : "off");
    } catch {
      // storage unavailable — the toggle still applies for this visit
    }
  }, [spiderOn]);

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
          eyeColor={theme.eyeColor}
          night={theme.night}
          ink={theme.ink}
          onDone={() => setLoading(false)}
        />
      )}
      <CursorDot color={theme.ink} />
      <Particles themeId={themeId} />
      {/* Vignette only — soft dark corners, NO grain anywhere. */}
      <div className="dt-vignette" aria-hidden="true" />
      {/* Fixed sibling of the book — never inside it, so the sticky stage is untouched. */}
      <div className="dt-theme-switcher" role="group" aria-label="Colour theme">
        {THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            data-theme={t.id}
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
        <button
          type="button"
          data-spider-toggle
          className={
            "dt-theme-pill dt-spider-pill" +
            (spiderOn ? " dt-theme-pill--active" : " dt-theme-pill--off")
          }
          aria-pressed={spiderOn}
          onClick={() => setSpiderOn((v) => !v)}
        >
          <span className="dt-spider-dot" aria-hidden="true" />
          Spider
        </button>
      </div>
      <SpiderOverlay enabled={spiderOn} />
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
        <p className="closing-band-credit" style={{ color: theme.ink }}>
          Black Widow Spider model by Aiden Vang — CC-BY-SA-4.0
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
