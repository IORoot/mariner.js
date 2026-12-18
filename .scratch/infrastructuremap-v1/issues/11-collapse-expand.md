# 11: Collapse / expand

**What to build:** Double-clicking a container collapses it to a single block with its label and a child-count badge, and double-clicking again expands it. Links into a collapsed container attach to the block's edge, and links entirely inside it are hidden. `[collapsed]` in the text sets the starting state. Collapse state lives in the shared view state, not the renderer, and clicking to collapse does not change the text.

Spec: `docs/superpowers/specs/2026-12-18-infrastructuremap-design.md`

**Blocked by:** 07, 10

**Status:** ready-for-agent

- [ ] Collapsing and expanding by double-click works at any nesting depth
- [ ] External links re-attach to the collapsed block's edge; internal links are hidden
- [ ] `[collapsed]` sets the starting state
- [ ] Collapse state is held in the view state, and toggling it leaves the text unchanged
