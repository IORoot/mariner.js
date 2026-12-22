# Connection outline colour and opacity

## Problem

Every renderer draws a connection as a centre line plus an outer part: a casing, a tube glow, rails, inked sides, a pixel outline, kerbs, or edges. Users want to change the colour and opacity of that outer part. They do not want a new border drawn on top.

## Decisions

- `outline-color` and `outline-opacity` on a connection set the colour and opacity of that renderer's existing outer part.
- `color` still controls only the centre line.
- Each renderer keeps its own outer-part width. Only colour and opacity are exposed.
- `outline: none` removes the outer part.
- With no outline colour set, each renderer keeps its own colour.
- Every renderer changes together.

## Per-renderer outer part

| Renderer | Outer part |
| --- | --- |
| standard | Casing layer around the line |
| anime | Inked edge lines |
| biodome | Ink lines on both sides (collars keep their own look) |
| specimen | Pencilled sides of the tubing |
| minimal | Kerbs (road surface uses `surface`) |
| storybook | Kerbs |
| scifi | Inked lines down each side of the hose (clamps keep their look) |
| duotone | Raised rails (the bed stays the centre) |
| tech | The violet end of the glass tubes, and the glow on the board around them |
| iso-pixel | Pixel depth-edge outline |
| iso-lowpoly | Flat edge along each side, 0.1 units, built into the line |
| sketch | None. The pen stroke runs along the centre, so `outline-color` has no effect |

## Implementation

- `packages/renderer-three-base/src/cables.ts`: `outerLook(link, theme, fallback)` resolves colour and opacity. `edgeRibbon(link, outer)` builds the lowpoly edge.
- `packages/renderer-iso-styles/src/kit.ts`: `Ink.opacity` for line materials.
- `packages/renderer-iso-pixel/src/outline.ts`: a border pass stores each cable's `userData.border` and mixes it into edge pixels.
- Attributes live in `packages/core/src/attributes.ts`, with the map field `outlineStyle: { color?, opacity? }`.

## Verification

- Attribute round-trip tests in core.
- `pnpm drive smoke` renders all 16 renderers without console errors.
- Screenshots with `outline-color: magenta, outline-opacity: 0.6` show the outer part in specimen, biodome and lowpoly. Iso-pixel's outline is too small to confirm at this zoom.

Not proven by tests: the exact look of each style at every zoom level.
