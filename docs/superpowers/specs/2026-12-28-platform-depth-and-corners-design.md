# Platform depth and corner radius

## What

Two settings for Platforms, each a Header Setting for the whole diagram and an Attribute on one Platform:

| Key | Range | Unset |
| --- | --- | --- |
| `platform-depth` | 0 to 4 Units; 0 is flat | 1 |
| `platform-radius` | 0 to 4 Units; 0 is square | each Renderer's own look |

The playground has sliders in steps of 0.25, in Settings → Platforms and in the properties panel.

## Rules

- A Platform's Attribute wins over the Header's Setting. It is not inherited by Platforms nested inside it.
- They apply to anything drawn as a Platform, so a holding Object (MySQL with databases) follows them once it holds something. Empty, it keeps its model. Collapsed blocks are unchanged.
- At 0 depth the top face keeps its colour, grid, border and Platform label.
- The radius rounds the footprint seen from above; larger than half a side is capped. Layout does not move to avoid a corner.

## How

- Layout writes the depth as the Platform's `size.height`, and places what stands on it at that height. So `size.height` and `position.z` in a Map need not be whole.
- The keys join the platform label settings (`DEBOSS_STYLE` in `attributes.ts`), which already parse, map and edit both forms.
- Renderers draw each Platform 1 Unit thick as before, then `renderer-three-base/src/slab.ts` rounds its corners and scales it to its depth. The styles that already round their Platforms (`clean`, `minimal`, `biodome`, `scifi`, `anime`) draw them square when a radius is set. Below 1 Unit of depth the inked silhouettes are left off, as they would cover the top.

## Tests

One Map test: depth in the Header and on a Platform changes heights and the positions of what stands on them. Looks are checked by eye (`pnpm drive`).
