# Security hardening after the audits

Status: agreed in conversation on 2026-12-24. Follows the audits in `docs/audits/`.

"The playground" is the web app. "The MCP token" is the secret that lets an AI client read and change diagrams through the playground's dev server. Points marked † were not discussed: they are defaults chosen while writing this, and are open to change.

## Problem Statement

The audits of 2026-12-23 found nothing critical or high in the full security review, but four things are worth fixing first:

1. **Publishing is exposed.** The publish workflow can run from any branch, and that branch's code can read `NPM_TOKEN`. `main` can be force-pushed or deleted. Secret scanning, push protection and Dependabot alerts are off. One stolen GitHub credential is enough to publish a malicious `mariner-js`.
2. **The dev server can give away the MCP token.** Its settings endpoint trusts headers that any program can fake, and doesn't check which machine is asking. The intro's `?steps` import reads whichever file its address names. The MCP port listens on every network address unless told not to.
3. **A shared diagram can freeze the tab of whoever opens it.** Sizes and positions have no upper limit: `size: 1000000000x1000000000` is accepted.
4. **A shared diagram can load an Icon from any website**, which tells that site the viewer's IP address and when they looked.

## Solution

- Releases go out only from `main`, after the maintainer approves them, with no long-lived npm token.
- The MCP token is given only to this machine, and MCP listens only on this machine unless the developer opens it up.
- The parser refuses oversized numbers with an ordinary error at the place they are written.
- The playground loads Icons only from its own files and jsDelivr, and says so when it leaves one out.

## User Stories

### Publishing

1. As the maintainer, I want releases to run only from `main`, so that unmerged code can't be published.
2. As the maintainer, I want to approve each release, so that a stolen credential can't publish by itself.
3. As the maintainer, I want to publish without a stored npm token, so that there is nothing long-lived to steal.
4. As the maintainer, I want to see one real release work before the old token is deleted, so that I am never left unable to publish.
5. As the maintainer, I want the exact values for npmjs.com, so that I can set it up without guessing.
6. As the maintainer, I want force-pushes to `main` and its deletion blocked, so that its history can't be lost.
7. As the maintainer, I want the changelog workflow to keep pushing to `main`, so that it still fills itself in.
8. As the maintainer, I want GitHub to block pushed secrets and report vulnerable dependencies, so that I hear about them early.
9. As someone installing `mariner-js`, I want each version to carry provenance, so that I can see what it was built from.

### MCP and the dev server

10. As a developer, I want other machines refused the MCP token whatever headers they send, so that opening the dev server to my network doesn't give it away.
11. As a developer, I want MCP to listen only on this machine by default, so that my token doesn't cross the network unencrypted.
12. As a developer with an AI client on another machine, I want to open MCP up with `MARINER_MCP_HOST`, so that I can still use it.
13. As a developer, I want the Settings tab's MCP section to work as before on my own machine, so that nothing changes for me.
14. As a developer, I want the `?steps` import to read only the intro's diagram, so that it can't be used to read my other files.
15. As a developer sharing a computer, I want the README to say what other accounts on it can still do, so that I can decide whether that matters.

### Oversized diagrams

16. As someone opening a Share link, I want an oversized diagram refused, so that my tab doesn't freeze.
17. As an author, I want the error to name the limit and point at the number, so that I can fix it.
18. As an author, I want every real diagram to work as it did, so that the limits never get in my way.
19. As an author moving or resizing on screen, I want an Edit that would pass a limit refused, so that my Source always parses.
20. As a developer using the library, I want the limits in the changelog, so that an upgrade doesn't surprise me.

### Icons

21. As someone opening a Share link, I want Icons from unknown sites left out, so that the sender can't learn my address.
22. As an author, I want Icons from the picker to keep working, in my own diagrams and in shared ones.
23. As an author, I want to be told why an Icon is missing, so that I don't think it is broken.
24. As someone reopening a Saved diagram that came from a link, I want the same rule, so that saving it doesn't get round it.
25. As a developer using the library, I want its Icon loading unchanged by default, so that my pages keep working.

## Implementation Decisions

### 1. Publishing and GitHub settings

- A GitHub environment called `release` allows deployments only from `main` and requires the maintainer's approval. The maintainer is the only collaborator, so approving their own release must be allowed.
- The publish job uses that environment, and npm trusted publishing instead of a token.
- **The job stops passing `NPM_TOKEN` in this same change.** npm tries trusted publishing first and falls back to a token, so with a token present a successful release would prove nothing.
- Trusted publishing needs npm 11.5.1 and Node 22.14 or later. Node 22 comes with an older npm, so the job must install a newer one. Whether the pinned pnpm (10.31.0) can publish this way was not confirmed. If it can't, pnpm packs the tarball, which still applies `publishConfig`, and npm publishes that file.†
- The maintainer adds a trusted publisher on npmjs.com:

  | Field | Value |
  |---|---|
  | Organization or user | `IORoot` |
  | Repository | `mariner.js` |
  | Workflow filename | `publish-npm.yml` |
  | Environment name | `release` |
  | Allowed actions | `npm publish` |

  npm doesn't check these when they are saved, and a saved entry can't be edited, only replaced.
- **`NPM_TOKEN` is kept until a real release has gone out this way and been checked.** Then the GitHub secret is deleted, the token is revoked on npmjs.com, and the package is set to disallow tokens. Until then a stolen GitHub credential can still reach it. That risk is accepted.
- A ruleset on `main` blocks force-pushes and deletion. It doesn't require pull requests, because the changelog workflow pushes to `main`.
- Secret scanning, push protection and Dependabot alerts are turned on.

### 2. MCP and `?steps`

- The check that a request comes from this machine, which the tab bridge already makes, moves beside the check for the playground's own page. The settings endpoint and the bridge both use it.
- MCP listens on `127.0.0.1` unless `MARINER_MCP_HOST` says otherwise. An existing setup that relies on other machines connecting must now set it to `0.0.0.0`. The README's table and its paragraph on other machines change to match.
- The `?steps` import handles only the intro's own diagram, compared by resolved path, and leaves every other address to Vite.
- Another account or program on the same machine can still fake the headers and get the token. This is accepted, and the README says so.

### 3. Limits

- `size` is at most 500 Units a side. Positions, `via` points, Loose ends, gaps and heights are at most 2,000 Units in either direction.
- They are checked where the numbers are read, so one set covers every Renderer. The error is an ordinary parse error with its position, and names the limit. Nothing is shrunk silently.
- An Edit that would write a number past a limit is refused, and the Source stays as it was.†
- Before the numbers are fixed, a diagram at the limits is drawn in every Renderer. If one freezes, the limits come down. The largest values in the templates and examples today are a size of 62 and a position of 120.
- A very large diagram laid out automatically may already reach past 2,000 Units, and moving a Node in it would then be refused. Check this with the largest generated diagram, and raise the position limit if needed.

### 4. Icons

- The playground allows registered Icons, image data written in the Source, its own files, and `https://cdn.jsdelivr.net`. Any other address is refused with a message naming the allowed source.
- Addresses are resolved against the page before they are compared, so `//example.com/x.svg` counts as another site.
- The rule covers the whole playground, not only diagrams opened from a link.
- The library's existing switch for Icon addresses is all or nothing. It gains a way to give the allowed origins; `true` and `false` keep their meaning, and the default stays "allow".† The playground sets it once, before the first diagram is drawn.
- A diagram that already uses an Icon from another site stops showing it in the playground.

### Order

Four pull requests from `main`: publishing, MCP and `?steps`, limits, Icons. They don't depend on each other. Each that a user would notice adds its changelog line; the publishing one is `Changelog: none`.

## Testing Decisions

Tests go through public interfaces and check what a caller sees. They extend existing test files. No new kind of test is needed.

- **Limits:** parse tests with values at each limit and one past it, checking the error's position; one text-edit test for a refused Edit. Prior art: the core parse and edit tests. Then `pnpm drive smoke`.
- **Icons:** jsDelivr, a registered Icon and a page's own file are allowed; another site and a `//` address are refused. The default allows all.
- **MCP:** in the existing MCP tests, a request from another address with matching faked headers is refused, one from this machine is answered, and the server listens on `127.0.0.1` when no host is set.
- **`?steps`:** the intro's diagram is read, and another file is not.
- **GitHub:** read each setting back, and confirm that a publish run from another branch is refused by the environment.

What this can't prove: that trusted publishing works. Only a real release shows that. After it, check that the version is on npm with provenance, that it installs, and that its tag exists.

## Out of Scope

- The playground's speed on phones, which needs its own spec.
- Sidebar tab and heading contrast, and the tabs' arrow keys.
- Vulnerable dependencies in `examples/`, which are not in the published package.
- A limit on how many Nodes, Links or characters a diagram has, and the audit's other low findings, such as slow regular expressions and the update server's default token.
- Requiring pull requests on `main`.
- Protecting the MCP token from other accounts on the same machine.
- Security headers for the public playground, which is hosted from `mariner-docs`.

## Further Notes

- The findings came from models reading the code. Rechecked against the code or live settings on 2026-12-24: the open GitHub settings, the workflow, the settings endpoint, the `?steps` import, the missing limits and the Icon default.
- Not reproduced: a freeze from an oversized diagram, and whether Vite's own file rules already stop the `?steps` read. Reproduce each before fixing it.
