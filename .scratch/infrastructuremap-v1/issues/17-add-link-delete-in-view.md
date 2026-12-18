# 17: Add / link / delete in view

**What to build:** You can build the diagram from the view. Drag an entity from an entity palette onto the map, or into a container to nest it. Drag from one node to another and pick a link type to create a link. Delete the selected node or link. Every action becomes a text edit.

Spec: `docs/superpowers/specs/2026-12-18-infrastructuremap-design.md`

**Blocked by:** 16, 13

**Status:** ready-for-agent

- [ ] Adding a node inserts a statement in the right container with a unique ID
- [ ] Dragging between nodes creates a link of the chosen type
- [ ] Deleting a node also removes its links; deletion keeps the surrounding formatting
- [ ] Covered by extending the existing text-edit tests
