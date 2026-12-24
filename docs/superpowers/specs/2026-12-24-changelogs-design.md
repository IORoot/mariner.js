# Changelogs

Status: agreed in conversation on 2026-12-24.

## Problem Statement

Nothing says, in one place, what changed in each Mariner project and when. Only the Grafana panel has a changelog, and it doesn't tell features from fixes.

## Solution

A `CHANGELOG.md` in each of the six repos (mariner.js, mariner-docs, mariner-grafana, mariner-importer, mariner-poller, mariner-viewer), kept up to date without anyone having to remember it, and shown on each docs site.

## The file

```markdown
# Changelog

## Unreleased

### Bug fixes

- One line about one change.

## 0.4.1 (2026-12-24)

One short sentence about the version.

### New features
### Bug fixes
### Changes
```

- Newest first. A heading is there only if it has bullets. `Changes` is for what is neither a feature nor a fix: removals, speed, renames.
- A bullet is one line, about something a user of the project would notice. Internal work (tests, specs, CI, refactors) is left out.
- mariner-docs has no versions, so its headings are dates, one for each day with changes, and have no sentence.
- The top section is open while its heading says `Unreleased`. `## 1.0.1 (Unreleased)` is open too: Grafana's version is chosen before it is released.

## Who writes it

1. Whoever makes the change, in the same pull request. `CLAUDE.md` in each repo says so.
2. If a push to `main` leaves `CHANGELOG.md` as it was, CI adds a bullet for each commit in it and commits that to `main`. No AI is involved, and no pull request fails for want of a changelog.

What CI does with a commit:

- `feat:` or a subject starting "Add" is a new feature, `fix:` or "Fix" is a bug fix, and anything else is a change.
- Left out: merge commits, releases, `chore:`, `refactor:`, `test:`, `ci:`, `build:`, `style:` and `spec:`, and commits that touch only internal files (specs, tests, scripts, CI, agent docs, lock files).
- `Changelog: none` on a line of its own in any commit message of the push leaves the whole push out.

## Releases

`pnpm changelog release 0.5.0 "Large diagrams lay out much faster."` gives the open section its version, today's date and its sentence. It refuses if there is nothing in it. From another repo: `node ../mariner/scripts/changelog.mjs release ...`.

The npm publish workflow stops if the version has no dated entry.

## Where the code is

One script, `scripts/changelog.mjs`, and one workflow, `.github/workflows/changelog.yml`, both here. The other five repos call the workflow from `main`.

## The docs sites

Each reads `CHANGELOG.md` from the project's `main` on GitHub when it builds, and the build fails if the file can't be read or has no versions in it. Nothing starts a build when a changelog changes: a page is as new as its site's last build.

- mariner-docs: a Changelog section with the pages **mariner.js** and **Documentation**. It also builds once a day, and by hand with "Run workflow".
- mariner-grafana and mariner-importer: one page each, for the project and not for its docs.
- mariner-poller and mariner-viewer have no site yet, so no page.

## History

mariner.js from 0.1.0, with all before it in 0.1.0. The importer, viewer and poller start with 0.1.0 (2026-12-24). Grafana's 1.0.0 and 1.0.1 stay unreleased, with their bullets sorted. mariner-docs has a heading for each day from 2026-12-20.

## Testing

`scripts/changelog.test.mjs`: changelog and commits in, changelog out. The commit that CI makes to `main` can only be seen on the first real merge.
