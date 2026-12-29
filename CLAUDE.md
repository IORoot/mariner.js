# mariner.js

Mermaid-style library: ` ```mariner ` text → Map (renderer-agnostic JSON) → swappable Three.js renderers, each one look (there are no themes), registered in `packages/mariner/src/index.ts`. Design spec: `docs/superpowers/specs/2026-12-18-mariner-design.md`.

The project was called inframap: ` ```inframap ` blocks and settings saved under that name are still read, on purpose.

## Hidden dependencies

**A real product** (device or cloud service) goes in a Pack in `packages/entities-catalogue`: one file `src/<pack>/<group>/<type>.ts` calling `product` (size, colours, name, shared drawing, voxel skin; copy `devices/apple/mac-mini.ts`), or for a cloud product `azureProduct`, `awsProduct` or `googleCloudProduct` from `src/cloud.ts`, which add the provider's stand and colours, a line in that group's `index.ts`, and a line in the group's zone of `examples/<section>.mariner`. A platform is one `platform(name, colour)` line in the group's `index.ts`, plus the example. Every renderer and test picks it up: don't touch their code. A new Pack is a line in `src/index.ts` under its Library section's name, and its own example.

**Software and code** are drawn from flat outlines with `src/symbol.ts`, which makes both the model and the voxels. Software: one file `src/software/<group>/<type>.ts` calling `software`, then as for a product. Code: `src/code/shapes.ts` has each idea once, and `src/code/languages.ts` says which language has it and in what colours; add it to `examples/<language>.mariner` (`c-sharp`, `c-plus-plus`). A new language is also a line in `packages/mariner/src/sections.ts` and its test.

**A generic type** goes in the starter Pack. It also needs: a voxel skin beside it in `entities-basic`, a place in `entities-basic/examples/all-entities.mariner`, and the lists in the `entities-basic` and `renderer-iso-lowpoly` tests. An object (not a platform) needs a model in `renderer-iso-lowpoly` and in every style of `renderer-iso-styles`, unless it is a plain shape built by `renderer-three-base/src/primitives.ts`. `text` has neither skin nor model: `renderer-three-base/src/words.ts` draws it for every renderer.

**A flat shape** is one entry in `entities-basic/src/flat.ts`, plus `entities-basic/examples/all-entities.mariner` and Mermaid's names for it in `playground/src/mermaid.ts`. Every renderer draws it from there: no skin or model.

## Adding a render option

Five places, listed in `docs/agents/render-options.md`.

## Secrets

Infisical: fetch one named key with `get-secret`. Never `list-secrets` with values, which prints every value into the transcript.

## Features

Write the spec in `docs/superpowers/specs/` before the first code change. Don't leave it to the end.

## Changelog

A change that a user would notice adds one line to the `Unreleased` section of `CHANGELOG.md` in the same pull request, under `New features`, `Bug fixes` or `Changes`. For internal work, put `Changelog: none` on a line of its own in a commit message; otherwise CI lists the commit messages. To release, start the `Release mariner-js` workflow by hand with the version and one short sentence. It runs the checks, bumps the version and changelog, publishes to npm, then tags and creates the GitHub Release (`docs/superpowers/specs/2026-12-25-release-workflow-design.md`).

## Formatting

Biome formats TS, JS and JSON: run `pnpm format` before committing. The pre-commit hook and CI run `pnpm format:check` and `pnpm lint` (Biome's linter; errors fail, warnings are shown). Review standards: `CODING_STANDARDS.md`.

## Seeing it run

`pnpm drive smoke` draws every renderer in headless Chrome and fails on console errors: run it after touching a renderer or a shader. `pnpm drive sheet [types] [--renderers=a,b]` pictures catalogue types in every renderer, front and back: look at them after touching a model (options at the top of `scripts/sheet.mjs`). `pnpm drive steps.json` clicks, types and screenshots (format at the top of `scripts/drive.mjs`).

## Testing rules (project-wide)

- Few, fast, high-value tests. No screenshot/browser tests.
- Test through public APIs: example diagrams as Map JSON snapshots, text-edit tests (text in → edit → text out), plus a few targeted tests for genuinely tricky logic.
- Prune continuously: before adding a test, extend or rewrite an existing one. Delete tests that no longer earn their keep.
- `pnpm test` runs everything, which is fine while it takes under 10 seconds; past that, run only what's affected (`vitest --changed` or the single package). The pre-commit hook and CI run it all.

## Agent skills

### Issue tracker

GitHub Issues (`gh`); specs in `docs/superpowers/specs/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five roles (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`) as GitHub labels. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` + `docs/adr/` at repo root. See `docs/agents/domain.md`.
