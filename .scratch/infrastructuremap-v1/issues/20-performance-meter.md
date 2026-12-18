# 20: Performance meter

**What to build:** Pressing `P` toggles a performance overlay, built into renderer-three-base so every renderer gets it. It shows FPS and frame time with a history graph; nodes, links and labels on screen against the totals in the diagram; draw calls and triangles; CPU time per frame; GPU time per frame where the browser supports measuring it, otherwise "n/a"; memory use in Chrome only; and how long parsing and layout took on the last update. It is on by default in the playground and off when embedded.

Spec: `docs/superpowers/specs/2026-12-18-infrastructuremap-design.md`

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] All listed metrics are shown; GPU time shows "n/a" where it can't be measured
- [ ] The meter itself adds negligible cost to each frame
- [ ] A generated 300-node diagram can be used to check the target
