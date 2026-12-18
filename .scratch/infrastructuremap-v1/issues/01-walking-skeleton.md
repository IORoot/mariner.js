# 01: Walking skeleton

**What to build:** A pnpm repository with several packages and the agreed package split (core, renderer-three-base, renderer-iso-pixel, entities-basic, inframap, playground), strict TypeScript, and one Vitest project per package. Typing flat statements like `server a "A"` into the playground editor produces a Map (validated with Effect Schema) using a simple grid layout, and the renderer draws a box per node that updates live as you type. This sets up the renderer contract (mount/update/dispose, camera get/set, ID-based events) and the split between view state and renderer.

Spec: `docs/superpowers/specs/2026-12-18-infrastructuremap-design.md`

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] `core` exposes `parse()` producing a Map that matches its Effect Schema; `core` has no Three.js dependency
- [ ] The renderer contract is defined in one place and the iso-pixel renderer implements it (plain boxes are fine for now)
- [ ] The playground shows an editor and live view; editing the text re-renders after a short delay
- [ ] The public API is plain TypeScript and Promises; Effect does not leak into public types
- [ ] One Map JSON snapshot test for a small example diagram; `vitest --changed` and running a single package's tests both work
