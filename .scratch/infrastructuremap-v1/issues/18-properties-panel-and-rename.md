# 18: Properties panel + rename

**What to build:** Selecting a node opens a side panel for editing its label, colour, icons and collapsed state; every change becomes a text edit. Renaming a node's ID updates every link that references it.

Spec: `docs/superpowers/specs/2026-12-18-infrastructuremap-design.md`

**Blocked by:** 16, 14, 15

**Status:** ready-for-agent

- [ ] Each panel field round-trips through the text
- [ ] Rename updates the node's ID and every link that references it
- [ ] Renaming to an existing ID is rejected
