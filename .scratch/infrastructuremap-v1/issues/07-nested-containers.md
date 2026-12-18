# 07: Nested containers

**What to build:** Containers nest to any depth using braces. Each container is drawn as a 1-unit-thick platform that grows to fit its children plus 1 unit of padding, with each nesting level 1 unit higher. Links between nodes at different nesting levels rise and drop over platform edges.

Spec: `docs/superpowers/specs/2026-12-18-infrastructuremap-design.md`

**Blocked by:** 06

**Status:** ready-for-agent

- [ ] Braces nest to any depth; container sizes are derived, never written by hand
- [ ] Children sit on their parent's platform, each level 1 unit higher than the one below
- [ ] Links across nesting levels route correctly and are visibly climbing or dropping
- [ ] The snapshot example covers 3 or more levels of nesting
