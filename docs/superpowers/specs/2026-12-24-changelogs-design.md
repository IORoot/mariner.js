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

`node scripts/changelog.mjs release 0.5.0 "Large diagrams lay out much faster."` gives the open section its version, today's date and its sentence. It refuses if there is nothing in it. The release workflow runs this step (see `2026-12-25-release-workflow-design.md`), so you don't run it by hand.

The npm publish workflow stops if the version has no dated entry.

## Where the code is

Each repo has its own script, `scripts/changelog.mjs`, and its own workflow, `.github/workflows/changelog.yml`. Nothing is shared or called across repos, so that no project's changelog depends on another project. A fix to the script is made in each repo that needs it.

The one exception is a page, not a process: mariner-docs reads mariner.js's `CHANGELOG.md` to show it.

## The docs sites

Each reads `CHANGELOG.md` from the project's `main` on GitHub when it builds, and the build fails if the file can't be read or has no versions in it. Nothing starts a build when a changelog changes: a page is as new as its site's last build.

- mariner-docs: a Changelog section with the pages **mariner.js** and **Documentation**. It also builds once a day, and by hand with "Run workflow".
- mariner-grafana and mariner-importer: one page each, for the project and not for its docs.
- mariner-poller and mariner-viewer have no site yet, so no page.

## History

mariner.js from 0.1.0, with all before it in 0.1.0. The importer, viewer and poller start with 0.1.0 (2026-12-24). Grafana's 1.0.0 and 1.0.1 stay unreleased, with their bullets sorted. mariner-docs has a heading for each day from 2026-12-20.

## Testing

Changelog and commits in, changelog out: `scripts/changelog.test.mjs` here, and `scripts/changelog.check.mjs` in the other repos, which each one's workflow runs with Node's own test runner before it touches the changelog. The commit that CI makes to `main` can only be seen on the first real merge.
