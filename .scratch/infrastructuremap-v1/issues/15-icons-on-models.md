# 15: Icons on models

**What to build:** SVG icons can be placed on models: `[icon: <name|path|url> on <slot|face>]`, repeatable. Entities define named icon slots; the faces top, front, left and right always work as a fallback, centring the icon on that face. Icons are pixelated to the voxel resolution and the palette by default, or kept sharp with `[crisp]`. Icons come from `registerIcons()` or a path/URL, are always drawn as images (never inserted into the page as SVG markup), and URL loading can be turned off by the embedding page.

Spec: `docs/superpowers/specs/2026-12-18-infrastructuremap-design.md`

**Blocked by:** 12

**Status:** ready-for-agent

- [ ] Icons render on named slots and on the fallback faces, and stay attached as the model rotates
- [ ] Pixelated and `[crisp]` modes both work
- [ ] An SVG containing a script never runs it
- [ ] With URL loading turned off, a URL icon is skipped with a warning, not an error
