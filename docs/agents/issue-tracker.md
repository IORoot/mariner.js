# Issue tracker: GitHub Issues

Issues for this repo live in GitHub Issues (`IORoot/mariner.js`), managed with the `gh` CLI. Specs live in `docs/superpowers/specs/`, not in issues.

## Conventions

- One issue per ticket, never a single combined tickets issue
- The spec lives in `docs/superpowers/specs/<YYYY-MM-DD-feature-slug>-design.md`; each issue's "Parent" section names it by path
- Triage state is a GitHub label (see `triage-labels.md` for the role strings)
- Blocking edges go in a "Blocked by" section listing issue numbers (`- #56`). Publish blockers first so the numbers exist
- Comments and conversation history are issue comments

## When a skill says "publish to the issue tracker"

`gh issue create --title ... --label <triage label> --body ...`, in dependency order.

## When a skill says "fetch the relevant ticket"

`gh issue view <number> --comments`. The user will normally pass the number or URL.

## Wayfinding operations

Used by `/wayfinder`. The **map** is one issue with one **child** issue per ticket.

- **Map**: an issue holding the Notes / Decisions-so-far / Fog body.
- **Child ticket**: an issue with the question in the body, linked to the map as a sub-issue or by a "Parent" line. A `Type:` line records the ticket type (`research`/`prototype`/`grilling`/`task`).
- **Blocking**: a "Blocked by" section of issue numbers. A ticket is unblocked when every issue it lists is closed.
- **Frontier**: open issues whose blockers are all closed and that are not claimed; lowest number wins.
- **Claim**: assign yourself (`gh issue edit <n> --add-assignee @me`) before any work.
- **Resolve**: comment the answer under an `## Answer` heading, close the issue, then append a context pointer (gist + link) to the map's Decisions-so-far.
