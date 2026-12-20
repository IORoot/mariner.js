# mariner.js

Isometric infrastructure diagrams from text, in the way Mermaid draws flowcharts.

```mariner
cloud internet "Internet"
region eu "EU West" {
  server web "Web"
  database db "Postgres"
}
internet --> web : HTTPS
web ==> db
```

## Run the playground

Needs Node 22.18 or later and pnpm.

```sh
pnpm install
pnpm dev
```

## Connect an AI (MCP)

`pnpm dev` also serves MCP (Streamable HTTP) on port 5180, and prints the command that connects Claude Code:

```sh
claude mcp add --transport http mariner http://localhost:5180/mcp --header "Authorization: Bearer <token>"
```

A connected AI can list, read, create and edit `.mariner` files in `diagrams/` at the repo root, and ask for the syntax and the Entity types, Icons and Renderers there are. It can also read and change the Source in the playground tab you focused last: the change shows at once, is one step to undo, and is listed in History. It can open a file in that tab, and save the tab's Source to a file; nothing is synced by itself. It can take a picture of the diagram in the tab, set the Camera, focus it on a Node, select a Node or Link, collapse and open Platforms, switch Renderer and ask for a Re-layout. While a tab can be driven it shows an **AI** button, which flashes on each change; click it to disconnect that tab until you reload it. It can't write Source that doesn't parse or has changed since it read it, delete a file, or reach anything outside that folder.

| Variable | Sets | Default |
|---|---|---|
| `MARINER_MCP_TOKEN` | The token a client must send | Made on first run, kept in `~/.config/mariner/mcp-token` (or under `XDG_CONFIG_HOME`), readable by you only |
| `MARINER_MCP_PORT` | The port | `5180` |
| `MARINER_MCP_HOST` | The address listened on; `127.0.0.1` keeps it to this machine | All addresses |
| `MARINER_MCP_DIR` | The diagrams folder; a relative path starts at the repo root | `diagrams` |

The port serves only MCP, and refuses requests from web pages (those with an `Origin`). Tabs connect by themselves, without the token, to the playground's own server, which only lets in its own page, opened on this machine. A tunnel or reverse proxy to the playground's port (not the MCP port) makes whoever uses it look as if they are on this machine, so don't put one there. The playground page stays on this machine, and a built playground has no MCP.

To connect from another machine, use this one's address in place of `localhost`. The server speaks plain HTTP, so **the token travels unencrypted** unless you put your own HTTPS tunnel in front of it. Anyone who has the token can read, add and change diagrams.

## Use it on a page

`render(source, element)` draws one diagram, and `run()` draws every `mariner` block on the page. There are plugins for remark (`mariner/remark`) and markdown-it (`mariner/markdown-it`); see `examples/`. The packages are not published yet.

A label may run to several lines (`\n`) in Markdown or HTML; the HTML is limited to formatting. Attributes set how it looks, and `href` makes it a link:

```mariner
server web "**Web**\n<span style='color:red'>primary</span>" [text-size: 14, text-color: #fff, text-bg: #2255cc, text-font: sans, text-padding: 6, href: https://example.com]
```

Colours of text, backgrounds and lines may carry an opacity (`#2255cc80`), and an object takes `opacity: 0.5`. What moves along a line takes `traffic-color` and `traffic-opacity`. A link may take an `id` (`a -> b [id: wan1]`), unique across the diagram like a node's id.

The header sets the same for every label (`%%{ text-size: 14, text-bg: #00000080 }%%`); a label's own attributes win.

`text-position` puts a label at the `top`, `bottom`, `left`, `right` or `center` of its object, and `text-offset: x,y` shifts it (right and down are positive).

`text-padding` takes one to four numbers in CSS's order: `4`, `4,8` or `8,3,6,1`.

`text-font` is `pixel`, `sans`, `serif`, `mono` or a font the page has loaded. Lines take the same attributes: `a --> b : label [text-size: 14]`.

A `%%{ renderer: sketch }%%` header picks how a diagram looks; the playground lists the renderers.

## Live values

Run the reference server with `MARINER_TOKEN=<token> pnpm update-server diagram.mariner`. It takes updates at `/update` and streams each one it accepts to open pages, which apply it with `connectUpdates(view, url)`. It keeps nothing, so a page shows values from the next update after it connects.

The server listens on `127.0.0.1:8787` and only lets the playground's pages read the stream; set `MARINER_HOST`, `MARINER_PORT` or `MARINER_ORIGINS` (comma-separated) to change that. The token is only for writing: it never goes to the browser.

Given the diagram's file (`pnpm update-server diagram.mariner`), the server names each id an update sends that the diagram doesn't have, and the poller logs it; without it the server accepts every id. A batch is `{"web": {"up": true, "cpu": {"value": 42, "unit": "%"}}}`: a value needs no `{value}` around it unless it has a unit. A body over 1 MiB is refused.

## Reading live values

Select an Object or a Link to list its metrics, with when each last arrived. Tick one to show it, `×` removes it, and for a percentage the boxes set where amber and red start. A value older than the stale timeout turns grey.

## Poller

The poller that feeds these values is a separate project, `mariner-poller` (kept in its own folder, `../mariner-poller`). It scrapes `node_exporter` or `windows_exporter` and posts batches to `/update`, sending the token in the `x-mariner-token` header. Its config and examples are documented there.

## Develop

| Command | Does |
|---|---|
| `pnpm typecheck` | Type-checks every package |
| `pnpm test` | Runs the tests |
| `pnpm drive smoke` | Draws every renderer in headless Chrome and fails on errors |
| `pnpm build` | Builds the playground |

Design notes are in `docs/superpowers/specs/`.
