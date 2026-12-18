# 12: Entity registry + .vox

**What to build:** Entities are split into renderer-agnostic entity types (footprint and height in units, link anchors, icon slots, colour roles) and per-renderer skins. Packs are registered with `registerEntities(pack)`. iso-pixel skins can be imported from MagicaVoxel `.vox` files as well as JSON voxel grids. Layout uses the entity type's footprint and links attach at its anchors.

Spec: `docs/superpowers/specs/2026-12-18-infrastructuremap-design.md`

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] Entity types live in `core` with no renderer dependency; skins live with the renderer or pack
- [ ] `registerEntities` adds a pack at runtime; an unknown entity type in the text is a typed error
- [ ] A `.vox` file loads as a skin, and its colour slots map to colour roles
- [ ] A missing skin for the current renderer falls back to a labelled box
