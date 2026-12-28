# mariner-status: one view of every Mariner project

## Why

Seven repos, one maintainer. Work gets left uncommitted, unmerged, unreleased or undeployed, and nothing shows it in one place.

## Where

A personal Claude Code skill, `~/.claude/skills/mariner-status`, not part of this repo. It has `SKILL.md` (what to do), `status.mjs` (what is true) and `status.test.mjs`.

Projects: `mariner.js`, `mariner-docs`, `mariner-grafana`, `mariner-importer`, `mariner-obsidian`, `mariner-poller`, `mariner-viewer`. The archived `mariner-pro` is left out.

## Commands

| Say | What happens |
|---|---|
| status | A table of what each project needs. Apart from `git fetch`, it changes nothing. |
| merge | Commit, push, open a PR, wait for checks, merge, confirm the docs deployed, clean up. Stops only if a check fails or a file looks secret or unrelated. |
| release | Proposes a version and a sentence for each project, and waits for approval. The approval also covers publishing the Grafana and Obsidian drafts. mariner.js still needs its approval on GitHub. |
| clean up | Deletes what is proven finished, and asks about the rest. |

## Decisions

- **A script finds the facts, Claude acts on them.** The table is the same every time.
- **A check that could not run is shown as such**, never as up to date.
- **An unreleased mariner-js bump is enough for a release.** mariner.js is released first, because its release puts a bump in the others.
- **Docs**: the script checks that each site loads, that nothing in it changed since it was deployed, and that mariner-js is current. Before a release, Claude also reads the unreleased changes against the pages.
- **A branch is finished only if a PR from it was merged into `main` and it has no commits after that PR.** "Nothing ahead of `main`" is not enough: that is also true of a branch another session has just started.
- **A worktree is removed only if its branch is finished**, nothing is uncommitted, and its ignored files can all be made again.
- **Stashes, temp files, spare clones and unfinished branches are listed**, and deleted only when the user says so.
- **Grafana, importer and poller do not run their tests on a PR**, so they are run on this Mac before one is opened.
- **Importer and poller get a publish workflow** like this repo's, in a PR each.

## Verification

`status.test.mjs` builds throwaway repos with real git and a stand-in for GitHub, then checks the needs and the clean-up list, and that cleaning up deletes only that list. It cannot prove merging or releasing: the first real one of each is watched.
