# 21: PNG export

**What to build:** The current view can be exported as a PNG at the current camera position, including the crisp labels, pixel-perfect and without blurring.

Spec: `docs/superpowers/specs/2026-12-18-infrastructuremap-design.md`

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] The exported PNG matches the current view, including labels
- [ ] Pixel edges stay hard (no smoothing)
- [ ] Available as `exportPng()` on the renderer contract
