import { useMemo } from "react";
import {
  layoutWord,
  WEIGHTS,
  type SpecimenStyle,
} from "./components/ui/dragon-type-specimen";

/**
 * Renders text in the REAL DRAKON face — the same stroked-polyline glyphs
 * the specimen component itself draws (exported `layoutWord` / `glyphPath`).
 * Outline styles use the component's own outline filter (feMorphology erode),
 * so the hollow look matches the book exactly. Glyph space: cap height 100,
 * baseline at y=100; thorned alternates reach about y -20..118.
 */
export default function DrakonWord({
  text,
  style,
  fill,
  className,
  outlineId,
  alt = false,
  stagger = false,
}: {
  text: string;
  style: SpecimenStyle;
  fill: string;
  className?: string;
  outlineId: string;
  alt?: boolean;
  stagger?: boolean;
}) {
  const weight =
    style === "bold" || style === "bold-outline"
      ? WEIGHTS.bold
      : WEIGHTS.regular;
  const isOutline = style === "outline" || style === "bold-outline";
  const lay = useMemo(
    () => layoutWord(text || " ", weight, 0, alt),
    [text, weight, alt],
  );
  const vbW = Math.max(lay.width, 1);
  return (
    <svg
      viewBox={`-14 -30 ${vbW + 28} 160`}
      className={className}
      role="img"
      aria-label={text}
      preserveAspectRatio="xMidYMid meet"
    >
      {isOutline ? (
        <defs>
          <filter
            id={outlineId}
            x="-5%"
            y="-10%"
            width="110%"
            height="120%"
          >
            <feMorphology
              in="SourceGraphic"
              operator="erode"
              radius="2.6"
              result="in"
            />
            <feComposite in="SourceGraphic" in2="in" operator="out" />
          </filter>
        </defs>
      ) : null}
      <g
        fill={fill}
        filter={isOutline ? `url(#${outlineId})` : undefined}
      >
        {/* NOTE: the x-offset lives on a wrapping <g> — the rise animation
            sets a CSS `transform` on the <path>, and a CSS transform would
            override the SVG `transform` attribute if both were on the path. */}
        {lay.glyphs.map((g, i) => (
          <g key={i} transform={`translate(${g.x} 0)`}>
            <path
              d={g.d}
              className={stagger ? "dt-glyph-rise" : undefined}
              style={
                stagger ? { animationDelay: `${i * 45}ms` } : undefined
              }
            />
          </g>
        ))}
      </g>
    </svg>
  );
}
