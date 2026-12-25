# Show which Mariner.js each project runs, and keep it current

## Problem Statement

Looking at Mariner Viewer, Mariner Importer, the poller, the Grafana panel or the documentation, I can't tell which Mariner.js release it is running. After a release I can't see whether each project picked it up.

## Solution

Every project says its own version and its Mariner.js version at the top of its README, in a pill on its documentation site, and in its changelog. A Mariner.js release updates all three without anyone editing them.

## User Stories

1. As a reader of a README, I want a pill under the title giving the Mariner.js version, so that I know what the project runs before reading further.
2. As a reader of a README, I want the project's own version beside it, so that I don't mistake one for the other.
3. As a Grafana user, I want the README and docs to say which Grafana the panel needs, so that I know whether I can install it.
4. As a reader of a documentation site, I want a pill in the top bar on every page, so that I can see the running versions wherever I land.
5. As a reader of a changelog, I want each version's section to say what Mariner.js it was built with, so that I can match behaviour to a release.
6. As a reader of a changelog, I want past sections to say it too, so that history is complete.
7. As the maintainer, I want a Mariner.js release to add "Updates Mariner.js to X" under Unreleased, so that the change is recorded.
8. As the maintainer, I want READMEs, sites and changelogs updated by the release alone, so that I never edit a version by hand.
9. As the maintainer, I want the poller joined to releases and tested against them, so that its version is a fact and not a label.
10. As the maintainer, I want a project's checks to fail if its README or changelog disagrees with its dependency, so that drift is caught.
11. As the maintainer, I want a release to leave the projects' own version numbers alone, so that releasing them stays my decision.
12. As the maintainer, I want the changelog's release step to keep the "Built with" line, so that releasing a project doesn't lose it.

## Implementation Decisions

- **One source.** The Mariner.js version is the exact `mariner-js` dependency in the project's `package.json`. The project's version is its `package.json` version. Grafana's requirement is the plugin manifest's `grafanaDependency`.
- **One script per repository**, the same in Viewer, Importer, poller and Grafana, with two commands. `write` sets the README pills and the changelog line from the sources above. `check` fails if they disagree.
- **README pills** are shields.io badge images on one line under the title, ending in a `<!-- versions -->` marker that the script rewrites.
- **Changelog line** is `Built with Mariner.js X.`, first in a section. Only an Unreleased section is ever rewritten; a released section keeps what it was built with. A version change also adds `Updates Mariner.js to X.` under Unreleased, creating the section if need be.
- **Release keeps the line.** The changelog release command carries it into the released section.
- **Changelog workflow** runs `write` after adding commits, so a new Unreleased section gets its line.
- **Update workflow** runs `write` after setting the version and commits the README and changelog with it, then starts the site build as now.
- **Documentation pill** is part of the site title, read from `package.json` when the site builds: "Viewer 0.2.0 · Mariner.js 0.5.2". `mariner-docs` shows the Mariner.js version alone, on its site and README.
- **Poller** takes `mariner-js` as an exact dev dependency, gains the update workflow, and is added to the release's fan-out, last so that a missing token permission doesn't stop the others.

## Testing Decisions

- The seam is each project's existing check run, which calls the script's `check`. It tests what a reader sees in the files, not how the script gets there.
- The poller adds one test: its batch is accepted by the update server that `mariner-js` ships.
- Prior art: the changelog checks (`changelog.check.mjs`) and the docs checks that compare pages with source.
- What this can't prove: that the next release updates everything. Only that release shows it. After building, the live pills are checked by hand.

## Out of Scope

- Releasing or bumping the version of any project on a Mariner.js release.
- Changes to what `mariner.js` itself displays.

## Further Notes

- `MARINER_FANOUT_TOKEN` must be given access to `mariner-poller`, which only the token's owner can do.
