# 16: Text-edit engine + drag to move

**What to build:** Dragging a node in the view moves it, snapping to whole units, and the change is written back into the text as a small, targeted edit that keeps the user's formatting and comments. The parser records exact source positions for every node, attribute and link. By default a drag writes `[at: x,y]`. If the node uses relative placement and the drag still fits it, the relative placement is kept and only `gap` changes or a `nudge` is added. Undo and redo come from the editor's history.

Spec: `docs/superpowers/specs/2026-12-18-infrastructuremap-design.md`

**Blocked by:** 08, 10

**Status:** ready-for-agent

- [ ] The parser records source positions for nodes, attributes and links
- [ ] Text-edit tests (text in → edit → text out) show formatting and comments are kept
- [ ] Drag writes `at`, or keeps relative placement and adjusts it, following the rule above
- [ ] Undo in the editor reverses a drag
