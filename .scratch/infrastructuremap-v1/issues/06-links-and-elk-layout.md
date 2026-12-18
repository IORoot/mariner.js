# 06: Links + elkjs layout

**What to build:** You can link nodes using all five link types (`-->`, `<-->`, `---`, `-.->`, `==>`), with an optional `: label` and `[color: …]`. elkjs replaces the simple grid layout; its results are snapped to whole units. Links render as right-angle cables on the ground plane that avoid entities, with an arrowhead pixel at directional ends and a link label in the overlay.

Spec: `docs/superpowers/specs/2026-12-18-infrastructuremap-design.md`

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] All five link types parse and render with distinct styles (dashed, thick, and so on)
- [ ] Node IDs are unique across the whole diagram; a duplicate ID or unknown link target is an error
- [ ] Node positions and link paths in the Map are whole units; cables turn only at right angles and don't pass through entities
- [ ] The Map snapshot example covers links (extend the existing example rather than adding many)
