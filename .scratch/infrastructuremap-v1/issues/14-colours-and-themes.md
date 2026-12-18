# 14: Colours & themes

**What to build:** Colours can be customised at three levels: theme palettes of any length (define your own or override single entries), theme mappings from entity colour roles to palette colours, and per-node `[color: …]` / `[color.<role>: …]` in the text. In iso-pixel, hex values snap to the nearest palette colour unless the theme allows any colour. A `gameboy` theme ships alongside `pico8`, and the diagram header `%%{ renderer, theme }%%` selects them.

Spec: `docs/superpowers/specs/2026-12-18-infrastructuremap-design.md`

**Blocked by:** 12

**Status:** ready-for-agent

- [ ] Custom palettes and single-entry overrides work
- [ ] Role mappings and per-node colour overrides apply correctly
- [ ] Hex values snap to the palette in iso-pixel unless the theme allows any colour
- [ ] The header selects the theme; `pico8` and `gameboy` both render correctly
