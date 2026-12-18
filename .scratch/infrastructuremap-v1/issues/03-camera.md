# 03: Camera

**What to build:** You can explore the map: an orthographic camera at the fixed isometric tilt (about 35.26°) with free spin around the vertical axis, pan and zoom using the mouse, trackpad and touch, and a reset button that returns to the default 45° view. Camera state is plain numbers held in the view state.

Spec: `docs/superpowers/specs/2026-12-18-infrastructuremap-design.md`

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Spin is free (not snapped) and the tilt stays fixed
- [ ] Pan and zoom work with mouse, trackpad and touch
- [ ] Reset returns to the default 45° view
- [ ] `getCamera`/`setCamera` return and accept plain numbers (pan, zoom, yaw)
