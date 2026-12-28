# Launching Mariner

Goal: people outside the project use Mariner. A launch is the day it is announced to strangers; the code itself is already public and on npm.

## Decided (2026-12-28)

- Everything is free. `mariner-pro` is frozen: its feature, levels and layers, is already free in 0.7.0.
- For homelab owners, DevOps, SREs, developers and cloud architects.
- The pitch: "Isometric infrastructure diagrams with live data, from code." It does not mention Mermaid.
- Every project is launched, not only the library.
- No feature freeze. Each release before the launch still goes through the release workflow.
- No fixed date: 12 January 2027 was turned down. It is announced when the projects below are ready.
- No round of five testers first. The first strangers to try it are the test, so feedback has to be easy to send.

## Proposed, not yet agreed

- One main announcement about Mariner, naming every project that is ready. Each project then gets its own post in the community it is for, one a week.

## Where each project stands

| Project | Now | Before it is announced |
| --- | --- | --- |
| Library and playground | On npm and marinerjs.com | README, licence and feedback (this change) |
| Grafana panel | GitHub release 1.0.1, sent to Grafana's catalogue and in review | Grafana's approval |
| Obsidian plugin | Version 0.0.1, a draft release | Andy looks it over, then publishes the release and submits it to Obsidian's plugin list |
| Importer | Run from a clone; not on npm | Publish to npm, so that one command runs it |
| Poller | Run from a clone; no LICENSE file | LICENSE file, publish to npm |
| Viewer | Built from a clone; no licence | Licence, and a built file to download |

## Steps

1. This repo: picture and playground link in the README, root licence, issue forms, Discussions.
2. Docs site: a playground button on the homepage, and a picture and description for shared links.
3. Submit the Obsidian plugin early, because other people decide how long the review takes.
4. Publish the importer and poller to npm, and a built viewer to download.
5. Announce with a Show HN, written by Andy, who answers the comments that day.
6. One community a week after that, following each one's rules on self-promotion.

## How we will know

Look two weeks after the announcement. The signs of use are issues and discussions from strangers, and diagrams people show. Stars show interest only, and npm downloads include automated ones, so neither proves use.

## Not checked

- Whether the Mariner name conflicts with a trademark.
- Whether product logos in the catalogue are used as their owners allow.
- The playground on phones and slow connections.
