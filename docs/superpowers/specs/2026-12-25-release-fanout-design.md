# Release fan-out: a new mariner-js release updates the repos that use it

## Why

Four repos use mariner-js and are pinned to old versions, or follow `main` with no release step:

| Repo | Uses | Package manager | Today |
|---|---|---|---|
| `mariner-docs` | the library from npm, and the playground built from `mariner.js` `main` | pnpm | Rebuilds daily from `main` |
| `mariner-grafana` | npm `0.4.1` | npm | Never updated |
| `mariner-importer` | npm `^0.4.1`, locked to `0.4.1` | pnpm | Never updated |
| `mariner-viewer` | npm `0.4.1` | npm | Never updated |

`mariner-importer-docs` and `mariner-viewer-docs` build from the importer and viewer source, not from npm, so they are not changed.

## What happens on a release

1. The release workflow (`publish-npm.yml`) publishes, tags and creates the GitHub Release, as now.
2. Its last job sends a `repository_dispatch` named `mariner-release`, with the version in `client_payload.version`, to each of the four repos.
3. Each repo's `update-mariner.yml` runs:
   1. Checks out `main`.
   2. Sets `mariner-js` to that exact version with the repo's package manager, which updates the lockfile.
   3. If nothing changed, stops.
   4. Runs the repo's own checks: the scripts that already exist for each repo.
   5. Commits to `main` and pushes, **only if every check passed**. If one fails, `main` is left as it was and the run fails.
4. A push made with the run's own token starts no workflows, so the job (or a `workflow_run` follower) starts the repo's deploy.

## Decisions

- **No pull request.** GitHub holds the workflow runs of a pull request opened with `GITHUB_TOKEN` until a person approves them, so a release would wait on approvals in every repo. The job's own checks are the gate. Only `mariner.js` asks for approval, on the release itself.
- **Exact versions.** Each dependency is `"mariner-js": "x.y.z"`, not `^x.y.z`, so every bump is a visible lockfile change.
- **The docs playground builds from the release tag.** The playground is private, and the npm package doesn't include it. `mariner-docs` checks out `IORoot/mariner.js` at `mariner-js-v<version>`, where `<version>` is the `mariner-js` version in its `package.json`. The site then shows the same code as the published package.
- **Two credentials, not three.** Only `mariner.js` holds a token, `MARINER_FANOUT_TOKEN`, a fine-grained personal access token with Contents write on the four repos, and nothing else, since a repository dispatch needs only that. The four repos push their own updates with their built-in `GITHUB_TOKEN`, so no token is stored in them.
- **Waiting for npm.** The release waits until npm serves the new version before it tells the repos.

## Failure handling

- If the dispatch fails for one repo, the release is still done. The release run shows the failure, and that repo can be started by hand with `workflow_dispatch`, giving the version.
- If the token expires, the dispatch step fails with an error. Rotate the token and re-run it.
- A repo's job re-run for the same version finds no change and stops.

## Not changed

- The release environment, its main-only rule and its approval.
- The release itself: the fan-out runs only after the GitHub Release exists.
- `mariner-importer-docs` and `mariner-viewer-docs`.
