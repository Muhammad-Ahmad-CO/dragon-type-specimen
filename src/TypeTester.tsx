import { useMemo, useState } from "react";
import DrakonWord from "./DrakonWord";
import type { SpecimenStyle } from "./components/ui/dragon-type-specimen";

/**
 * Type Tester — type any word and see it live in the REAL DRAKON face
 * (the specimen component's own exported glyph renderer, not a lookalike
 * font). Weight pills switch the real styles, a size slider scales the
 * word, an Alternates toggle swaps in the thorned forms, and preset chips
 * jump straight to a word. The word rises in letter by letter on change.
 */

const STYLES: { id: SpecimenStyle; label: string }[] = [
  { id: "regular", label: "Regular" },
  { id: "bold", label: "Bold" },
  { id: "outline", label: "Outline" },
  { id: "bold-outline", label: "Bold Outline" },
];

const PRESETS = ["DRAKON", "AHMED", "SNARL", "VENOM", "FIRE"];

const ALLOWED = /[^A-Z0-9\-.:!/? ]/g;

export default function TypeTester({
  ink,
  night,
}: {
  ink: string;
  night: string;
}) {
  const [word, setWord] = useState("AHMED");
  const [style, setStyle] = useState<SpecimenStyle>("bold");
  const [size, setSize] = useState(160);
  const [alt, setAlt] = useState(false);

  const clean = useMemo(
    () => word.toUpperCase().replace(ALLOWED, "").slice(0, 12) || "DRAKON",
    [word],
  );

  return (
    <section
      className="dt-tester"
      style={{ background: night }}
      aria-label="Type tester"
    >
      <div className="dt-tester-inner">
        <p className="dt-tester-kicker" style={{ color: ink }}>
          Try it yourself
        </p>
        <h2 className="dt-tester-title" style={{ color: ink }}>
          Type Tester
        </h2>
        <div className="dt-tester-rule" style={{ background: ink }} />
        <p className="dt-tester-note" style={{ color: ink }}>
          Type any word — it is set live in the real DRAKON face.
        </p>

        <div className="dt-tester-word" style={{ height: size + 24 }}>
          <DrakonWord
            key={clean + style + (alt ? "-alt" : "")}
            text={clean}
            style={style}
            fill={ink}
            outlineId="dt-tester-outline"
            alt={alt}
            stagger
            className="dt-tester-svg"
          />
        </div>

        <div className="dt-tester-controls">
          <label className="dt-tester-field">
            <span style={{ color: ink }}>Your word</span>
            <input
              type="text"
              value={word}
              maxLength={12}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              placeholder="AHMED"
              aria-label="Word to preview"
              onChange={(e) =>
                setWord(e.target.value.toUpperCase().replace(ALLOWED, ""))
              }
              style={{ borderColor: ink, color: ink }}
            />
          </label>

          <div className="dt-tester-group" role="group" aria-label="Style">
            {STYLES.map((s) => (
              <button
                key={s.id}
                type="button"
                className={
                  "dt-tester-pill" +
                  (style === s.id ? " dt-tester-pill--active" : "")
                }
                aria-pressed={style === s.id}
                onClick={() => setStyle(s.id)}
                style={
                  style === s.id
                    ? { background: ink, color: night, borderColor: ink }
                    : { borderColor: ink, color: ink }
                }
              >
                {s.label}
              </button>
            ))}
            <button
              type="button"
              className={
                "dt-tester-pill" + (alt ? " dt-tester-pill--active" : "")
              }
              aria-pressed={alt}
              onClick={() => setAlt((v) => !v)}
              style={
                alt
                  ? { background: ink, color: night, borderColor: ink }
                  : { borderColor: ink, color: ink }
              }
            >
              Alternates
            </button>
          </div>

          <label className="dt-tester-slider">
            <span style={{ color: ink }}>Size · {size}px</span>
            <input
              type="range"
              min={80}
              max={240}
              step={4}
              value={size}
              aria-label="Preview size"
              onChange={(e) => setSize(Number(e.target.value))}
              style={{ accentColor: ink }}
            />
          </label>
        </div>

        <div className="dt-tester-presets">
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              className="dt-tester-chip"
              onClick={() => setWord(p)}
              style={{ borderColor: ink, color: ink }}
            >
              {p}
            </button>
          ))}
        </div>

        <p className="dt-tester-meta" style={{ color: ink }}>
          {clean.length} letters · {style}
          {alt ? " · thorned alternates" : ""} · A–Z 0–9
        </p>
      </div>
    </section>
  );
}
