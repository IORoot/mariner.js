# MCP settings in the playground

Status: ready-for-agent

Terms are those of `GLOSSARY.md`. Builds on `2026-12-19-mcp-server-design.md`.

## Problem Statement

The MCP server starts with `pnpm dev` and runs until the dev server stops. To stop an AI connecting, or to see or replace the token, the person has to edit environment variables or the token file and restart. Nothing in the playground shows whether MCP is running or what the token is.

## Solution

The Settings tab gets an MCP section, shown only under the dev server. It shows whether MCP is running and at what address, starts and stops it, and shows the token, copies the Claude Code command, and replaces the token. Changes take effect immediately, without restarting the dev server.

## User Stories

1. As a playground user, I want to see whether MCP is running and its address, so that I know whether an AI can connect.
2. As a playground user, I want to start and stop MCP from Settings, so that I can cut off an AI without stopping the dev server.
3. As a playground user, I want stopping MCP to disconnect every AI and tab, so that nothing still has access.
4. As a playground user, I want to see the token only when I ask, so that it is not on screen by accident.
5. As a playground user, I want to copy the token, or the whole `claude mcp add` command, so that connecting is one paste.
6. As a playground user, I want to replace the token, so that a leaked one stops working.
7. As a playground user, I want a clear reason when MCP cannot start, such as a taken port, so that I know what to change.
8. As a playground user, I want the section hidden in a static build, so that the build is unchanged.

## Implementation Decisions

**Control** (`src/mcp/control.ts`)
- One object owns the MCP server: `status`, `start`, `stop`, `token`, `regenerate`, and `close`. Operations run one after another, so repeated clicks cannot race.
- `start` and `stop` change only the server, not the tab bridge. The bridge is created once. Stopping closes every tab's connection and refuses new ones until MCP starts again.
- `regenerate` writes a new random token to the same owner-only file, then restarts the server if it is running. Connected AIs must reconnect with the new token.
- If `MARINER_MCP_TOKEN` is set, the token is fixed by the environment. Regenerate is refused and the page says so.
- On/off is not remembered across dev server restarts: MCP starts on, as before.

**Endpoint** (dev server only)
- `POST /__mariner/mcp` with JSON `{ action }`, where action is `status`, `start`, `stop`, `token` or `regenerate`. Each returns the status as JSON. `token` also returns the token.
- A request is refused unless its `Origin` is the playground's own page, as the tab bridge already checks. A POST without an `Origin` is refused. Reads of the token therefore come only from the page itself.
- The status has no token. The token travels only in answer to the `token` action.

**Port and host** stay environment variables (`MARINER_MCP_PORT`, `MARINER_MCP_HOST`). The section shows the address but does not edit them. Changing them needs a restart, as now.

**Page** (`src/mcp-settings.ts`, a new section in `index.html`)
- Loaded only under `import.meta.env.DEV`, like the tab client. The section stays hidden if the endpoint does not answer.
- Shows: status (running at address / stopped / cannot start, with the message); a Start or Stop button; the token, hidden until Show; Copy token; Copy Claude Code command, which fetches the token and copies `claude mcp add --transport http mariner <url> --header "Authorization: Bearer <token>"`; Regenerate, after a `confirm`.
- Text is set with `textContent`, never `innerHTML`.

## Testing Decisions

Few tests, through the control's public behaviour, in the existing `test/mcp.test.ts`:
- Stopping refuses the old connection; starting again accepts it with the same token.
- Regenerating makes the old token fail and the new one work; a token set by the environment cannot be regenerated.

The endpoint's origin check and the page are checked by hand with `pnpm dev`, and with `pnpm drive` if needed. No screenshot or browser tests.

## Out of Scope

- Editing the host from the page. (The port can be edited: see `2026-12-22-settings-and-metrics-restyle-design.md`.)
- Remembering on/off across restarts.
- Several tokens or read-only access.
