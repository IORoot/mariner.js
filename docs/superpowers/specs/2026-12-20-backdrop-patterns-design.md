# More backdrop textures and grid patterns

Extends `2026-12-20-backdrop-textures-design.md`. The sea texture is redrawn, and the set of textures and grid patterns grows to suit maps of places and of infrastructure.

## Textures

Each texture is painted in code, once, and tiles seamlessly.

| Value | What it is |
| --- | --- |
| `grass` | Green turf, with darker and lighter tufts (as now). |
| `fields` | Crop strips and tilled furrows (as now). |
| `sea` | **Redrawn.** Deep blue water with a light-to-dark gradient, long gentle wave lines, and white foam crests. |
| `sand` | Beach: pale sand with fine grains and a few pebbles. |
| `forest` | Woodland: overlapping tree canopies, shaded, in several greens. |
| `snow` | Snow: white ground with soft blue hollows and sparkle. |
| `tarmac` | Road surface: dark asphalt with fine grit. For city and yard maps. |

The sea waves are sine curves over a whole number of periods across the tile, so they meet at the edges.

## Grid patterns

`BackdropGrid.kind` gains two values, alongside `"line"` and `"dot"`:

- `"cross"`: a small plus at each crossing, in place of a bare dot.
- `"triangle"`: three families of lines at 60 degrees, giving triangles.

Spacing, unit and colour work as they do for the other kinds.

## How it is drawn

- The texture list and the grid kinds are in `packages/core/src/renderer.ts`. `packages/renderer-three-base/src/texture.ts` paints the textures. `packages/renderer-three-base/src/grid.ts` generates the grid. `drawGrid` in `renderer-three-base/src/index.ts` draws each kind.
- The playground's Texture and Grid selects list every value, and `toolbar.ts` accepts only the listed ones from saved settings.
- A plus mark is two short segments, a quarter of the spacing long each way, centred on the crossing.
