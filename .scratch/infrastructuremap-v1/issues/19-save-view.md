# 19: Save view

**What to build:** Camera moves and collapse clicks stay temporary until you press "save view". It writes the camera into the diagram header and `[collapsed]` attributes into the text, so an embedded diagram opens at the saved angle and collapse state.

Spec: `docs/superpowers/specs/2026-12-18-infrastructuremap-design.md`

**Blocked by:** 16, 11, 03

**Status:** ready-for-agent

- [ ] Saving writes or updates `camera` in the `%%{ }%%` header without disturbing other header keys
- [ ] Collapse state is written as `[collapsed]` attributes, and removed for containers that are now expanded
- [ ] Reloading the text restores the saved view
