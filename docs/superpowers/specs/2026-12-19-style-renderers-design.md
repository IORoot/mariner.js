# Ten style renderers

## Styles (reference images in the request)
`sketch` (ink line art; themes `mono`, `colour-pencil`), `minimal` (flat vector), `storybook`, `specimen` (pencil, glass cases), `anime` (ink outline, cel colour), `clean` (flat 3D), `duotone` (yellow/black plus one other pair), `scifi`, `biodome`, `tech` (glossy white, glowing lines).

All ten are built: `sketch`, `minimal` and `tech` first, then the rest.

`standard` (added after the ten) is a plain technical diagram for real use: conventional symbols and true equipment shapes, one accent per category, a border pattern per platform type. It alone sets names in a sans-serif under each object (`Style.labels`).

## Decisions
- Each style has its own set of models for the 20 object types; no finished objects are shared, only drawing tools. A type is reinterpreted per style but stays familiar (a server still reads as a rack or tower).
- Built in code; no imported assets. Recognisably in style, not a copy of the reference art.
- Decoration lives on the objects (plus platform edges for `storybook`, `biodome`); no free-standing scenery.
- Isometric only: no perspective or background blur. Rotation, zoom and editing work in every style.
- A style may have its own footprints, within 50% of the type's. An object stays centred on the same spot; the text is always in the type's terms, so switching style never edits it.

## Structure
Package `renderer-iso-styles`: `kit.ts` (primitives), `drawing.ts` (a `Style` turned into a `ThreeDrawing`), `styles/<name>/`.
`core` `refit`/`unfit` convert a Map to and from a style's footprints; `renderer-three-base` applies them when a drawing gives `footprint`.

## Animation
- Line traffic (`three-base/traffic.ts`): `pulses`, `comet`, `gradient`, `dashes`, `packets`, `chevrons`, `dots`, `none`. Each style has a default; `a --> b [traffic: comet]` or the properties panel overrides it. Lines without arrows have none unless asked.
- Objects move through `kit.animate` (`spin`, `roll`, `bob`, `slide`, `throb`, `blink`) in every style, each object out of step with its neighbours. The Animation switch and reduced motion stop everything.
