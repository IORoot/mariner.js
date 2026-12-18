# 02: iso-pixel look

**What to build:** The diagram looks unmistakably 8-bit: the scene renders at a low internal resolution and is scaled up with no smoothing, colours are limited to the PICO-8 palette, lighting is flat, and models have a 1px dark outline. A `server` is drawn from a voxel skin defined as a JSON voxel grid. Entity types without a skin show a labelled generic box. This settles the spec's open question about the exact resolution and outline technique.

Spec: `docs/superpowers/specs/2026-12-18-infrastructuremap-design.md`

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] The low-resolution render is scaled up with nearest-neighbour filtering; pixels stay hard-edged at every zoom level
- [ ] Every colour on screen comes from the active palette (PICO-8 by default)
- [ ] 1px outlines are visible on voxel models
- [ ] `server` renders from a JSON voxel grid skin; an unknown type falls back to a box
- [ ] The chosen resolution and outline technique are recorded (ADR or spec update)
