# 08: Manual placement

**What to build:** You can override the automatic layout: `[at: x,y]` sets an absolute position within the parent and pins the node; `right-of`/`left-of`/`above`/`below` with an optional `gap` place a node relative to another; `nudge: dx,dy` shifts it from its automatic position; `z: n` raises it. Directions refer to the default 45° view. Links are re-routed after overrides are applied.

Spec: `docs/superpowers/specs/2026-12-18-infrastructuremap-design.md`

**Blocked by:** 07

**Status:** ready-for-agent

- [ ] Each override produces the expected unit positions (covered by one snapshot example plus one targeted test)
- [ ] Pinned (`at`) nodes are respected and automatic layout works around them
- [ ] Relative placement against a node in a different container is an error with a source location
- [ ] Links touching moved nodes are re-routed with no overlaps
