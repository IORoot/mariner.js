# iso-lowpoly renderer — Design Spec

- **Date:** 2026-12-18
- **Status:** Agreed design; starts after v1 is built and reviewed
- **Builds on:** `2026-12-18-infrastructuremap-design.md` (renderer contract, entity types vs skins, themes)

## 1. Summary

A second renderer, `iso-lowpoly`: the same Map and the same isometric camera as `iso-pixel`, drawn at full screen resolution with detailed low-poly models, soft lighting and small looping animations. Node positions and sizes, the DSL, editing and view state do not change between renderers.

## 2. The look

- **Equipment** is chunky, detailed sci-fi hardware: bevelled edges, screens, vents, LEDs.
- **Scene** is bright and saturated: soft shadows, floors made of rounded tiles, deep navy background.
- **References** (style only): an isometric sci-fi room asset sheet, and https://i.pinimg.com/originals/33/ba/cb/33bacbf8e419103fe6823f9d599f1f50.gif (tile dioramas with a one-second loop). **All models are original**; no third-party assets are copied.
- Full screen resolution, antialiased. No pixelation, palette snapping or outline pass.
- Colours are used exactly as written (`[color: #…]` is not snapped). Theme colour roles work as in `iso-pixel`.
- Icons are always drawn at full resolution.

## 3. Models

- Built in code from rounded and bevelled shapes.
- `.glb` files are also accepted as skins, registered through `registerEntities` under `iso-lowpoly`. Materials named after colour roles take that role's colour; the model is fitted to the entity type's footprint and height.
- Every one of the starter entity types gets a skin. A missing skin falls back to a labelled box.

## 4. Containers

- Platforms of rounded tiles.
- Optional low walls, for rooms and racks: `[walls]` on a container, off by default. The walls stand on the two sides farthest from the camera so they never hide the contents, and fit within the container's padding, so layout is unchanged. `iso-pixel` ignores the attribute.

## 5. Animation

- Decorative only: blinking LEDs, spinning fans, scrolling screens, turning dishes. Nothing indicates real status. The design leaves room for live data to drive them later.
- **Traffic on links:** small pulses travel along cables in the arrow's direction (both ways for `<-->`, none for `---`).
- An off switch (render option and playground control). Animation is off when the system asks for reduced motion.
- Nothing animates while the diagram is off screen or the tab is hidden.
- PNG export captures the current frame.

## 6. Approval gate

Server, database, router, firewall and cloud are built first, animated, and approved by the user before the other 21 are made.

## 7. Performance

Target: 300 nodes render smoothly with animation on, on current WebGL2 browsers. Check with the performance meter and the generated 300-node diagram.

## 8. Out of scope

Live status data, a tilting camera, walk-through or perspective views, and bought or third-party asset packs.
