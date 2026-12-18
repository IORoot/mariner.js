# 09: Layout stability + re-layout

**What to build:** Editing feels stable. Re-layout runs about 150 ms after the last keystroke, previous positions are passed to the layout so untouched nodes stay where they were, and nodes that do move animate there over about 250 ms. A re-layout button runs a fresh full layout. It can also run automatically every 3s, 5s, 10s, 30s or 1 min; automatic re-layout waits while the user is dragging, has a selection or is typing, and pinned nodes never move.

Spec: `docs/superpowers/specs/2026-12-18-infrastructuremap-design.md`

**Blocked by:** 08

**Status:** ready-for-agent

- [ ] A one-line edit doesn't reshuffle unrelated nodes
- [ ] Moved nodes animate instead of jumping
- [ ] The re-layout button and the interval setting (off/3s/5s/10s/30s/1m) work
- [ ] Automatic re-layout waits during a drag, a selection or typing; `at` nodes never move
