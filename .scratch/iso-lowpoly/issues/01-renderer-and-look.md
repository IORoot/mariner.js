# 01: Renderer and look

**What to build:** Choosing `iso-lowpoly` in the header, embed options or playground draws the same Map at full resolution with soft shadows, rounded floor tiles, a navy theme and labelled boxes. Themes belong to a renderer: a theme from another renderer falls back to this one's default.

Spec: `docs/superpowers/specs/2026-12-18-iso-lowpoly-renderer-design.md`

**Blocked by:** infrastructuremap v1 reviewed and merged

**Status:** ready-for-agent

- [ ] Switching renderers keeps positions, camera, collapse state and selection
- [ ] Picking, highlighting, dragging, labels and PNG export work as in iso-pixel
- [ ] Each renderer offers only its own themes
