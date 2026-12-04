# Dragon Type Specimen — DRAKON Typeface

A scroll-driven type-foundry specimen book that a glossy black dragon lives in.
Seven pages play inside one pinned sticky stage over 700svh of scroll; the
dragon is WebGL2, the display face is an original angular slab serif built
from stroked polylines. No images, no fonts to load — React is the only import.

Built as a Vite + React + TypeScript app from the MIT component by
**Kedhareswer Naidu** (https://kedhar.pages.dev), `dragon-type-specimen`
v1.0.0 (2026-09-30). The component source in
`src/components/ui/dragon-type-specimen.tsx` is used as-is with default props
(DRAKON / TYPEFACE / STUDIO WYRM / 2026, red #de0902, ink yellow #fdc80f);
only the app shell (App.tsx, main.tsx, index.css, index.html) is new.

## Develop

```sh
npm install
npm run build   # tsc + vite build -> dist/
```

## Notes

- The component uses a handful of Tailwind utility classes; they are
  reproduced in plain CSS in `src/index.css` so the build stays
  dependency-free.
- Do not put the specimen inside an element with `overflow: hidden` or
  `auto` — that breaks `position: sticky`. The root uses `overflow: clip`.
- On phones the page shows as a band across the middle — by design
  (landscape-oriented scene, 1600 × 1000).

## Theme switcher (added 3 Dec 2026, user order)
- `src/App.tsx` (component untouched): fixed top-right switcher with three pills —
  Ember (default; background #de0902, night #000000, ink #fdc80f, dragon #2b2621,
  eye #ff2a1a), Onyx & Silver (background #0b0a0b, night #000000, ink #d9d9d9,
  dragon #1c1a18, eye #e8ecf1), Emerald (background #0f3b2c, night #050807,
  ink #e8f0c8, dragon #23201c, eye #9dff3a — the combo from demo-custom.tsx).
  Themes are passed as props; the component re-tints live per frame via its
  `cfg.current.rgb` (no remount, scroll position kept). Choice persists in
  localStorage key `drakon-theme`. The closing band is tinted per theme
  (background = night, text = ink); body background follows the theme too.
- Verified with CDP screencast-pump probes on a file:// copy of dist
  (headless Chrome blocks http://127.0.0.1; bundle is a self-contained IIFE so
  the module script converts to classic deferred for verify copies only):
  cover + settled glyph-set page per theme (desktop 1440px), phone 390px cover,
  mid-scroll switch keeps scrollY, reload restores the stored theme, closing
  band colours confirmed by computed style, zero console errors, no overflow.
  Shots: /tmp/dragon-theme-shots/, /tmp/dragon-harness/, /tmp/dragon-band/;
  probes: /tmp/dragon-probe.py, /tmp/dragon-probe2.py, /tmp/dragon-probe3.py.
- Final dist: JS index-B2lwZgbO.js, CSS index-05SDCZiD.css (harness ?p= build
  was reverted; identical hash confirms the clean build).

## Black widow spider (added 4 Dec 2026, user order)
- `src/SpiderOverlay.tsx`: a fixed transparent Three.js canvas (`public/assets/black-widow-spider.glb`)
  floats above the book (z 9000, below the switcher at 9999, `pointer-events: none`). The spider
  follows the cursor: it turns toward the pointer, walks after it with the model's built-in `Walk2`
  animation, and stops (built-in `idle_0`) where the cursor stops. Locomotion is a real-spider scurry:
  short fast darts (~0.15–0.30s at ~2.25x base speed, Walk2 at 1.7x rate) alternating with full freezes
  (~0.2–0.6s, idle), small random heading jitter per burst and an occasional (~1 in 4) wider sidestep;
  every burst re-aims at the cursor so it always converges. Size ~160px desktop / ~108px phone.
  Toggle pill ("Spider") sits in the theme-switcher cluster; default ON, persisted in localStorage key `drakon-spider`. Works on all
  7 pages and on phones. Orthographic top-down camera; the model faces its local +Z (verified
  visually — see `FORWARD_OFFSET` in SpiderOverlay.tsx).
- Credit (CC-BY-SA-4.0, required): "Black Widow Spider" model by Aiden Vang
  (https://sketchfab.com/3d-models/black-widow-spider-4d67969a3243460ab2a536a60e4c4de5),
  shown in the closing band under the main text.
