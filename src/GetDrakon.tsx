/**
 * "Get DRAKON" — foundry pricing section (demo prices, no real payment).
 * Four single weights + the Full Family + one Premium Limited Edition card
 * at exactly 2× the Family price ($298 = 2 × $149), called out on the card.
 * The premium card is golden and shiny: animated gold shimmer sweep, gold
 * gradient border, soft glow, LIMITED EDITION badge. Buy buttons show a
 * short demo note via onBuy (handled by App's toast).
 *
 * Card behaviour (clean-room, inspired by the MIT-licensed Holo Card on
 * 21st.dev — a mouse-tracking spotlight that follows the pointer across a
 * card — and the tilt/glare pattern of pricing cards there): each card
 * tracks the pointer and drives CSS vars --mx/--my (spotlight position)
 * and --rx/--ry (subtle 3D tilt). All effects are our own code; no
 * 21st.dev source, assets or logos are used.
 */

function hexToRgba(hex: string, alpha: number): string {
  const m = hex.replace("#", "");
  const v =
    m.length === 3
      ? m
          .split("")
          .map((c) => c + c)
          .join("")
      : m;
  const n = parseInt(v, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

interface Card {
  name: string;
  price: number;
  tag: string;
  points: string[];
  premium?: boolean;
}

const CARDS: Card[] = [
  {
    name: "Regular",
    price: 49,
    tag: "The workhorse",
    points: ["Clean angular slabs", "Covers & posters", "Desktop licence"],
  },
  {
    name: "Bold",
    price: 49,
    tag: "The shouter",
    points: ["Heavy 14-unit strokes", "Headlines that bite", "Desktop licence"],
  },
  {
    name: "Outline",
    price: 49,
    tag: "The ghost",
    points: ["Hollow eroded forms", "Overlays & layering", "Desktop licence"],
  },
  {
    name: "Bold Outline",
    price: 49,
    tag: "The beast",
    points: ["Bold + hollow", "Maximum presence", "Desktop licence"],
  },
  {
    name: "Full Family",
    price: 149,
    tag: "All four styles",
    points: [
      "Regular · Bold · Outline · Bold Outline",
      "Thorned alternates included",
      "Save $47 vs singles",
    ],
  },
  {
    name: "Premium Limited Edition",
    price: 298,
    tag: "2× the Family price",
    points: [
      "All four styles + alternates",
      "Commercial licence included",
      "Numbered certificate · only 100 licences",
    ],
    premium: true,
  },
];

export default function GetDrakon({
  ink,
  night,
  onBuy,
}: {
  ink: string;
  night: string;
  onBuy: (name: string) => void;
}) {
  const finePointer =
    typeof window !== "undefined" &&
    window.matchMedia("(pointer: fine)").matches;

  const trackPointer = (e: React.PointerEvent<HTMLElement>) => {
    if (!finePointer) return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    el.style.setProperty("--mx", `${x}px`);
    el.style.setProperty("--my", `${y}px`);
    // Subtle tilt only — the type must stay perfectly readable.
    el.style.setProperty("--rx", `${((y / r.height - 0.5) * -5).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${((x / r.width - 0.5) * 5).toFixed(2)}deg`);
  };

  const clearPointer = (e: React.PointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    el.style.removeProperty("--rx");
    el.style.removeProperty("--ry");
  };

  return (
    <section
      className="dt-pricing"
      style={{ background: night }}
      aria-label="Get DRAKON"
    >
      <div className="dt-pricing-inner">
        <p className="dt-pricing-kicker" style={{ color: ink }}>
          Foundry
        </p>
        <h2 className="dt-pricing-title" style={{ color: ink }}>
          Get DRAKON
        </h2>
        <div className="dt-pricing-rule" style={{ background: ink }} />
        <p className="dt-pricing-note" style={{ color: ink }}>
          Demo prices — no real payment is taken.
        </p>

        <div className="dt-pricing-grid">
          {CARDS.map((c) => (
            <article
              key={c.name}
              className={
                "dt-price-card" + (c.premium ? " dt-price-card--premium" : "")
              }
              style={
                c.premium
                  ? {
                      ["--glow" as string]: "rgba(255, 243, 176, 0.55)",
                      ["--glow-soft" as string]: "rgba(255, 243, 176, 0.35)",
                    }
                  : {
                      borderColor: ink + "44",
                      background: night,
                      ["--glow" as string]: hexToRgba(ink, 0.4),
                      ["--glow-soft" as string]: hexToRgba(ink, 0.16),
                    }
              }
              onPointerMove={trackPointer}
              onPointerLeave={clearPointer}
            >
              {/* Pointer-following spotlight layer (Holo Card behaviour). */}
              <span className="dt-price-glow" aria-hidden="true" />
              {c.premium ? (
                <span className="dt-price-badge">Limited Edition</span>
              ) : null}
              <h3 style={{ color: c.premium ? "#1a1405" : ink }}>
                {c.name}
              </h3>
              <p
                className="dt-price-tag"
                style={{ color: c.premium ? "#4a3808" : ink }}
              >
                {c.tag}
              </p>
              <p
                className="dt-price-amount"
                style={{ color: c.premium ? "#1a1405" : ink }}
              >
                ${c.price}
              </p>
              {c.premium ? (
                <p className="dt-price-2x">2× the Family price</p>
              ) : null}
              <ul>
                {c.points.map((p) => (
                  <li
                    key={p}
                    style={{ color: c.premium ? "#2e2305" : ink }}
                  >
                    {p}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className={
                  "dt-price-buy" +
                  (c.premium ? " dt-price-buy--premium" : "")
                }
                style={
                  c.premium
                    ? undefined
                    : { borderColor: ink, color: ink }
                }
                onClick={() => onBuy(c.name)}
              >
                Buy {c.premium ? "Premium" : c.name}
              </button>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
