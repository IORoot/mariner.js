# 03: One round-trip test over every attribute definition

**What to build:** One test that, for each definition, takes an example value through every place it is accepted: parse, Map, an unrelated Edit that must leave it in the text, and removal restoring the original Source. A definition without an example fails it. Replaces the per-attribute cases that it covers; keep the geometry tests.

Spec: `docs/superpowers/specs/2026-12-19-attribute-definitions-design.md`

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] Adding a definition without an example fails the test
- [ ] Attribute-by-attribute cases now covered by the round trip are removed
- [ ] Whole suite still passes in under 10 seconds
