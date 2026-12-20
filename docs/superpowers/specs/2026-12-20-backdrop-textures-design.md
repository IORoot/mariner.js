# Background textures: grass, fields and sea

The background controls let the user pick a colour and a grid behind the diagram. A plain colour is often too bare for a map of a site or a town, so the user also wants a ground texture: grass, fields, or sea.

## Behaviour

- The Background section gets a **Texture** choice: None, Grass, Fields, Sea. None is the default, and the colour and grid work as they do now.
- A texture is laid on the ground under the diagram, across the whole view. Platforms, objects and links stand on it, and the grid, if set, is drawn on top of it.
- A texture is drawn in place of the colour the ground would have had. The background colour still shows past the edge of the ground, at the horizon.
- The choice is saved between visits with the rest of the background settings, and is written into the look like the colour and grid.
- The textures are drawn by the code, so they need no image files and work offline.
  - **Grass**: green ground with darker and lighter tufts.
  - **Fields**: rows of tilled earth and crop strips, in golden and brown.
  - **Sea**: deep blue water with pale wave lines.

## How it is drawn

- `Backdrop` in `packages/core/src/renderer.ts` gets an optional `texture` with the values `"grass"`, `"fields"` and `"sea"`.
- `renderer-three-base` owns the drawing, so every renderer gets it with no change of its own. A new file, `texture.ts`, paints each texture onto a small canvas once and keeps it. The canvas becomes a `CanvasTexture` on one large ground plane, under the grid, and repeats it.
- The plane is lowered below the grid, so the grid's lines sit above the texture. It is hidden when no texture is set.
- The texture is set in `update()`, where the backdrop's colour is already read, and the plane is shown or hidden there.
- The mariner API takes the new option through `Backdrop`, and the playground's Background section gets the Texture select in `index.html`, read by `toolbar.ts`.

## Not in this change

- Textures are not tinted by the colour picker. Each texture has its own fixed palette.
- No texture follows the view's camera or zoom beyond the ground plane's reach.
