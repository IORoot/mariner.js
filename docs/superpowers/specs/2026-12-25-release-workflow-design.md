# Release workflow: one release, kept in step on npm and GitHub

## Why

npm has mariner-js 0.5.0, while the GitHub Release marked Latest is 0.4.1. The publish workflow pushes the npm package and a git tag, but it never creates a GitHub Release, so GitHub drifted. Its checks also run twice, once in `check.yml` and again inside the publish job, and a release needs a separate manual bump commit first.

## What it becomes

Two workflows.

| Workflow | Runs when | Does |
|---|---|---|
| `check.yml` (unchanged) | Pull requests, and pushes to `main` | Format, lint, typecheck, tests, build. |
| `publish-npm.yml`, named "Release mariner-js" | Started by hand, with a version and a one-sentence summary | Everything a release needs, in the order below. |

`changelog.yml` stays as a backstop. On each push to `main` it adds the commits that have no changelog line yet.

**The release workflow keeps the filename `publish-npm.yml`.** npm's trusted publisher for `mariner-js` is bound to that filename, and a saved publisher can't be edited, only replaced. Renaming the file would mean replacing it on npmjs.com.

## The release, step by step

Inputs: `version` (e.g. `0.5.1`) and `summary` (one sentence for the changelog).

The job uses the `release` GitHub environment, so it runs only from `main` and waits for the maintainer's approval.

1. **Refuse to start** unless the version is `x.y.z`, npm doesn't already have `mariner-js@x.y.z`, and no tag `mariner-js-vx.y.z` exists.
2. **Check the code**: install with the frozen lockfile, then run format, lint, typecheck, tests and build. This is the only place the release checks run.
3. **Bump on a copy of the tree**: set `packages/mariner/package.json` to the version, then run `node scripts/changelog.mjs release <version> "<summary>"`. That turns the Unreleased section into the version's dated section. The script refuses if nothing is unreleased.
4. **Publish to npm** from a packed tarball with `--provenance`, using trusted publishing with no token. npm is the step that can't be undone, so it comes before anything is pushed.
5. **Commit and push** the bump to `main` as `release <version>`, with `Changelog: none`.
6. **Tag** `mariner-js-v<version>` and push the tag.
7. **Create the GitHub Release** `mariner-js-v<version>`, titled `mariner-js <version>`, with the version's changelog section as its notes, and marked Latest.

If step 5 or later fails after npm has the version, the release is half done. Re-running cannot publish it again, so the commit, tag and GitHub Release are made by hand. The run log says which step failed.

## Changelog

- Contributors keep adding lines under Unreleased in their pull requests, as `CLAUDE.md` asks.
- `changelog.yml` fills in commits that were missed, as now.
- The release stamps the section. It refuses an empty Unreleased section, so a release always has notes.

## GitHub Releases backfill

Once this is merged, create GitHub Releases for `mariner-js-v0.4.2`, `v0.4.3` and `v0.5.0` from their changelog sections, and make `v0.5.0` Latest. This is done by hand, once, not by the workflow.

## Not changed

- The `release` environment, its main-only rule and approval.
- No `NPM_TOKEN` in any workflow. The secret's removal is a separate, manual step.
- `check.yml` and `changelog.yml`.

## Checks

- The release workflow is checked by reading it, and by running `node scripts/changelog.mjs release` against a copy of the changelog with a test summary.
- A real run is the only full test, and it publishes. The next real release is that run.
