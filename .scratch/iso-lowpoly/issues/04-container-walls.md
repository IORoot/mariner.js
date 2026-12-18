# 04: Optional container walls

**What to build:** `[walls]` on a container adds low walls on the two sides farthest from the camera.

Spec: `docs/superpowers/specs/2026-12-18-iso-lowpoly-renderer-design.md`

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Walls move as the camera spins and never hide the contents
- [ ] Layout is identical with and without walls; iso-pixel ignores the attribute
- [ ] Covered by extending an existing parse test
