# 04: Labels overlay

**What to build:** Node labels are drawn in a crisp layer at full screen resolution with a pixel-style font, not inside the low-resolution 3D render. They follow their node through pan, zoom and spin, and fade out when they crowd each other.

Spec: `docs/superpowers/specs/2026-12-18-infrastructuremap-design.md`

**Blocked by:** 03

**Status:** ready-for-agent

- [ ] Labels stay readable at default zoom on top of the low-resolution scene
- [ ] Labels track their node during pan, zoom and spin without visible lag
- [ ] Overlapping labels fade out
- [ ] The label font is chosen and recorded (open question in the spec)
