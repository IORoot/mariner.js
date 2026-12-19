# MCP server on the playground

Status: ready-for-agent

Terms are those of `GLOSSARY.md`. "The tab" means a browser tab with the playground open. The user's word "code" is written as **Source**.

## Problem Statement

A diagram can only be written and looked at by a person. An AI asked to draw or change one has no way to reach the Source in the playground, to learn whether what it wrote parses, or to see the picture that came out. The person has to copy text back and forth and describe the diagram in words.

## Solution

The playground's dev server also serves MCP. An AI connected to it can read and change the Source in the tab while the person watches, see the diagram as a picture, and move around it. It can also work on `.mariner` files in one folder without any tab open.

Anyone holding the token can connect, from this machine or across the network. The playground page itself stays on this machine.

## User Stories

### Starting and connecting

1. As a playground user, I want `pnpm dev` to start the MCP server, so that there is nothing extra to run.
2. As a playground user, I want `pnpm dev` to print the command that adds the server to Claude Code, so that connecting is one paste.
3. As a playground user, I want a token generated on first run and reused afterwards, so that my AI tool stays connected across restarts.
4. As a playground user, I want to set the token with `MARINER_MCP_TOKEN`, so that I can choose or rotate it.
5. As a playground user, I want the generated token kept out of the repo, so that I do not commit it and the dev server cannot serve it.
6. As a remote AI user, I want to connect over the network with the token, so that I need not be on the machine running the playground.
7. As the owner of the machine, I want a request without the right token refused, so that strangers cannot touch my diagrams.
8. As the owner of the machine, I want the network port to serve only MCP, so that opening it does not expose the project's files.
9. As the owner of the machine, I want requests from other websites refused, so that a page I visit cannot drive my playground.
10. As a playground user, I want to change the MCP port and address, so that it can avoid clashes or be kept to this machine.
11. As a playground user, I want the playground to keep working if the MCP port is taken, with a clear message, so that a clash does not stop me drawing.

### Writing Source

12. As an AI, I want to read the Source in the tab, so that I know what is there.
13. As an AI, I want the Source's syntax and the available Entity types, Icons and Renderers, so that what I write is valid.
14. As an AI, I want to replace one passage of the Source, so that a small change does not rewrite the rest.
15. As an AI, I want to replace the whole Source, so that I can draw a new diagram.
16. As an AI, I want Source that does not parse to be refused with its line and column, so that I can correct it.
17. As a playground user, I want a refused change to leave my editor untouched, so that the AI cannot break what is on screen.
18. As a playground user, I want a change refused if the Source has moved on since the AI read it, so that my typing is not overwritten.
19. As a playground user, I want each AI change to be one undo step and one History entry, so that I can take it back.
20. As a playground user, I want the diagram and share link to update as they do when I type, so that nothing is out of step.
21. As a playground user, I want unchanged Nodes to stay where they are after an AI change, so that the diagram does not jump about.

### Looking at the diagram

22. As an AI, I want a picture of the diagram with its Labels, so that I can check my work.
23. As an AI, I want to set the Camera (pan, zoom, turn, isometric or top), so that I can show a particular angle.
24. As an AI, I want to select a Node or Link, so that I can point something out to the person.
25. As an AI, I want to focus the Camera on a Node, so that it is in the middle and readable.
26. As an AI, I want to collapse and open Platforms, so that I can simplify or reveal detail.
27. As an AI, I want to switch Renderer, so that I can change the look.
28. As an AI, I want to ask for a Re-layout, so that every Node is placed afresh.
29. As an AI, I want to be told when an id does not exist, so that I do not think something happened.

### Tabs

30. As a playground user, I want my tab to connect by itself, so that there is no setup in the page.
31. As a playground user with several tabs, I want the AI to drive the one I focused last, so that it acts on what I am looking at.
32. As an AI, I want to be told the address to open when no tab is connected, so that I can ask the person for it.
33. As a playground user, I want an "AI" indicator while the tab is connected, so that I know it can be driven.
34. As a playground user, I want the indicator to flash on each change, so that I notice what was the AI's doing.
35. As a playground user, I want clicking the indicator to disconnect the tab until I reload it, so that I can stop the AI.
36. As a playground user, I want the tab to reconnect by itself after the dev server restarts, so that I need not reload.
37. As a user of a static build of the playground, I want it to work as before with no indicator and no errors, so that hosting is unaffected.

### Files

38. As an AI, I want to list the `.mariner` files in the diagrams folder, so that I can find one.
39. As an AI, I want to read, create and edit those files with no tab open, so that I can work unattended.
40. As an AI, I want the same parse and moved-on checks for files as for the tab, so that I cannot save a broken or stale file.
41. As an AI, I want to open a file in the tab, so that the person can see it and I can take a picture of it.
42. As an AI, I want to save the tab's Source to a file, so that what was worked on is kept.
43. As a playground user, I want undo to bring back the text that opening a file replaced, so that nothing is lost.
44. As the owner of the machine, I want the AI confined to `.mariner` files inside the diagrams folder, so that a token holder cannot read or write anything else.
45. As the owner of the machine, I want no way to delete files, so that the AI cannot destroy work.
46. As a playground user, I want to change which folder is used, so that I can keep diagrams where I like.

## Implementation Decisions

**Where it runs**
- A dev-server plugin in the playground starts the MCP server. Nothing about it is in a static build or in the published `mariner` library's browser code.
- MCP is served with the official TypeScript SDK over Streamable HTTP, on a second port (default 5180) bound to all addresses. That port serves nothing else.
- The playground page keeps the dev server's own port and binding.
- Settings, all environment variables: `MARINER_MCP_TOKEN`, `MARINER_MCP_PORT`, `MARINER_MCP_HOST`, `MARINER_MCP_DIR`.
- Transport is plain HTTP. HTTPS for internet access is the owner's tunnel; the README says so, and that the token travels unencrypted without one.

**Access**
- One token with full access, sent as a bearer token and compared in constant time.
- Without `MARINER_MCP_TOKEN`, a random token is generated, saved to a file readable only by its owner, in the owner's configuration folder and so outside what the dev server serves, and reused.
- The MCP port refuses any request with a foreign `Origin`.

**The bridge to the tab**
- The server pushes commands to the tab and the tab posts back results, on the dev server's own origin, so the tab needs no token. Both directions refuse other origins, and a tab on another machine.
- The tab reports when it gains focus. Commands go to the connected tab focused most recently, and fail if the tab does not answer within a set time.

**Tools**
- Reference: syntax, Entity types, Icons, Renderers. These come from what the library has registered, so they cannot fall out of date.
- Source (tab or file): read, replace a passage, replace all. A read returns a revision. Every write must give the revision it was based on and is refused if that is no longer current. A replaced passage must occur exactly once.
- Files: list, create, open in tab, save tab to file. Saving over an existing file needs that file's revision.
- View (tab only): picture, set Camera, select, focus, collapse or open, set Renderer, Re-layout. The picture is the existing PNG export.
- Every write is parsed before it is applied; a failure returns the parse error's message, line and column.
- A write to the tab goes through the same path as the editor's own changes, so History, the share link and layout behave as usual.

**Library additions**
- The view gains a public way to set which Platforms are Collapsed and to focus the Camera on a Node. Neither writes to the Source.

**Files**
- The folder is `diagrams/` at the repo root by default, created when first written to.
- Paths are relative to it and must end `.mariner`. Absolute paths, paths that climb out and symbolic links leading out are refused.

## Testing Decisions

A good test checks only what an MCP client, a playground user or the file system can observe: a tool's reply, what a tab is asked to do, and what ends up in a file.

**One seam: the MCP port.** A test starts the server with a temporary diagrams folder and a fake tab speaking the bridge, then calls tools as an MCP client over HTTP. Few tests, covering:
- A wrong token and a foreign origin are refused.
- A file is created, read and edited; invalid Source is refused with a line and column; a stale revision is refused.
- Paths outside the folder are refused.
- A write to the tab reaches the most recently focused tab; with no tab the reply gives the address to open.

Prior art: the update server tests run a real HTTP server and call it from the test; the poller tests use a fake endpoint.

The tab's side of the bridge and the indicator are checked by hand with `pnpm drive`, not by a test. The new view calls are covered by extending the existing view tests in `core`. No screenshot or browser tests, per the project rules.

## Out of Scope

- The Library, History and Settings tabs, and colour themes.
- Live Metrics. The update API already takes them.
- Tools for single Edits such as "add node" or "set colour": the AI writes text.
- Automatic sync between a file and the tab.
- Deleting or renaming files.
- Several tokens, read-only access, HTTPS, and MCP from a hosted or static build.
- A headless browser for pictures of files.

## Further Notes

- Build on a new branch off `live-data`, which is not merged yet.
- Anyone with the token can change the Source on screen and the files in the diagrams folder. That is the intent.
