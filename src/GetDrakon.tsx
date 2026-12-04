/**
 * "Get DRAKON" — foundry pricing section (demo prices, no real payment).
 * Four single weights + the Full Family + one Premium Limited Edition card
 * at exactly 2× the Family price ($298 = 2 × $149), called out on the card.
 * The premium card is golden and shiny: animated gold shimmer sweep, gold
 * gradient border, soft glow, LIMITED EDITION badge. Buy buttons show a
 * short demo note via onBuy (handled by App's toast).
 */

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
                  ? undefined
                  : { borderColor: ink + "44", background: night }
              }
            >
              {c.premium ? (
                <span className="dt-price-badge">Limited Edition</span>
              ) : null}
              <h3 style={{ color: c.premium ? "#1a1405" : ink }}>
                {c.name}
              </h3>
              <p
                className="dt-price-tag"
                style={{ color: c.premium ? "#6b5312" : ink }}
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
                    style={{ color: c.premium ? "#3d2f0a" : ink }}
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
