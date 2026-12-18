# infrastructuremap

Mermaid-style library: ` ```inframap ` text → Map (renderer-agnostic JSON) → swappable renderers (first: iso-pixel, 8-bit voxel isometric, Three.js). Design spec: `docs/superpowers/specs/2026-12-18-infrastructuremap-design.md`.

## Testing rules (project-wide)

- Few, fast, high-value tests. No screenshot/browser tests.
- Test through public APIs: example diagrams as Map JSON snapshots, text-edit tests (text in → edit → text out), plus a few targeted tests for genuinely tricky logic.
- Prune continuously: before adding a test, extend or rewrite an existing one. Delete tests that no longer earn their keep.
- Run selectively: each package is its own Vitest project; during development run only what's affected (`vitest --changed` or the single package), never the full suite by default. Full suite runs only pre-release / in CI.

## Agent skills

### Issue tracker

Local markdown tickets under `.scratch/<feature>/issues/`; specs in `docs/superpowers/specs/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five roles (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`) as `Status:` lines. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` + `docs/adr/` at repo root. See `docs/agents/domain.md`.
