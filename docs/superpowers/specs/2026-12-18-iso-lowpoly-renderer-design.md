# iso-lowpoly renderer — Design Spec

- **Date:** 2026-12-18
- **Status:** Agreed design. Starts after v1 is built and reviewed.
- **Builds on:** `2026-12-18-infrastructuremap-design.md` (renderer contract, entity types vs skins, themes)

## 1. Summary

A second renderer, `iso-lowpoly`. It draws the same Map from the same isometric camera as `iso-pixel`, at full screen resolution, with detailed low-poly models, soft lighting and small looping animations. Positions, sizes, the DSL, editing and view state are shared with `iso-pixel` and do not change. It is the default when the Source names no renderer.

## 2. The look

- **Equipment** is chunky, detailed sci-fi hardware: bevelled edges, screens, vents, LEDs.
- **Scene** is bright and saturated, with soft shadows, floors of rounded tiles and a deep navy background.
- **References (style only):** an isometric sci-fi room asset sheet, and https://i.pinimg.com/originals/33/ba/cb/33bacbf8e419103fe6823f9d599f1f50.gif (tile dioramas with a one-second loop). **All models are original.** No third-party assets are copied.
- Full screen resolution, antialiased. No pixelation, palette snapping or outline pass.
- Colours are used exactly as written. `[color: #…]` is not snapped. Theme colour roles work as they do in `iso-pixel`.
- Icons are drawn at full resolution.

## 3. Rendering approach

- Shares `renderer-three-base` with `iso-pixel`: camera controls, label overlay, picking, PNG export and the performance meter. Only the drawing differs.
- Standard lit materials, with a directional light casting soft shadows (PCF). A hemisphere light fills the shadows so they stay coloured rather than black.
- Rounded tiles and bevels are built as geometry once per size and cached, then reused.
- Repeated parts (floor tiles, LEDs) use instanced meshes so 300 nodes stay within the frame budget.
- Renders at the device pixel ratio, capped at 2.

## 4. Models and the skin contract

- A skin for this renderer is a factory `(size, colours) → Object3D`. It takes the entity type's footprint and height and the resolved colour roles, and returns a group.
- Named animated parts are children of the group, named by convention (e.g. `led:status`, `fan:rear`, `screen:main`), so the animation layer can find them without knowing the model.
- Built-in models are written in code from rounded and bevelled shapes. Their look is set by the approval gate (§6).
- `.glb` files are also accepted as skins, registered through `registerEntities` under `iso-lowpoly`. Materials named after colour roles take that role's colour. The model is scaled to fit the footprint and height.
- A missing skin falls back to a labelled box.

## 5. Containers

- Platforms of rounded tiles.
- Optional low walls for rooms and racks, set with `[walls]` on a container and off by default. The walls stand on the two sides farthest from the camera, so they never hide the contents. They fit inside the container's padding, so layout is the same with or without them. `iso-pixel` ignores the attribute.

## 6. Animation

- Decorative only: blinking LEDs, spinning fans, scrolling screens, turning dishes. Nothing indicates real status. The design leaves room for live data to drive them later.
- **Mechanism:** one shared clock drives every animation. Each animated part is a small function of time (for example, an LED blink is a step of 0 or 1 over a period). No per-model physics or tweening libraries.
- **Traffic on links:** small pulses travel along cables in the arrow's direction. Both ways for `<-->`, none for `---`.
- **Off switch:** a render option and a playground control. Animation is off when the system asks for reduced motion.
- **Pausing:** nothing animates while the diagram is off screen or the tab is hidden.
- PNG export captures the current frame.

## 7. Approval gate

Server, database, router, firewall and cloud are built first, to set the style. **The user pre-approved all models (2026-12-18)**, so the other 21 follow without stopping.

## 8. Performance

Target: 300 nodes render smoothly with animation on, on current WebGL2 browsers. Check with the performance meter and the generated 300-node diagram. Record the figures and the hardware used.

## 9. Testing

Follows the project testing rules in CLAUDE.md. There are no screenshot or browser tests for this renderer.

- **Skin contract:** one test that every registered `iso-lowpoly` skin returns a group with the expected footprint and named animated parts.
- **Animation:** one test that the shared clock stops when paused, and that the off switch is respected.
- **Existing tests:** extend the iso-pixel contract test to cover the new renderer, rather than writing a second copy.
- Visual checks are manual, in the playground.

## 10. Open decisions (need your answer)

- **Lighting ratio:** shadow strength is set by eye in the sample models.
- **Walls default:** `[walls]` defaults to off. Say if you'd rather it default to on for `room`-type containers.

## 11. Out of scope

Live status data, a tilting camera, walk-through or perspective views, and bought or third-party asset packs.
