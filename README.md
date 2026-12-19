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

The reference server takes updates at `/update` and streams each one it accepts to open pages, which apply it with `connectUpdates(view, url)`. It keeps nothing, so a page shows values from the next update after it connects.

To try it, run each of these in its own terminal:

```sh
MARINER_TOKEN=dev-token pnpm update-server
pnpm fake-exporter                      # stands in for node_exporter
pnpm poller examples/live/poller.yaml   # polls every 5 s here; the default is 30 s
pnpm dev
```

Open `http://localhost:5173/?updates=http://127.0.0.1:8787/events` and put this in the editor:

```mariner
server web "**Web** server"
database db
web ==> db [id: wan1]
```

Green dots appear within a few seconds. Click the server or the link and tick a metric to see its value; `cpu` and bandwidth need two polls.

To watch this machine instead of the fake, on a Mac: `brew install node_exporter`, run `node_exporter --web.listen-address=127.0.0.1:9101`, and use `pnpm poller examples/live/poller-mac.yaml`. It reports `web` and the Link `wan1`. macOS reports no interface speed, so a Link target there gives it as `speed`, in Mbit/s.

The server listens on `127.0.0.1:8787` and only lets the playground's pages read the stream; set `MARINER_HOST`, `MARINER_PORT` or `MARINER_ORIGINS` (comma-separated) to change that. The token is only for writing: it never goes to the browser.

Given the diagram's file (`pnpm update-server diagram.mariner`), the server names each id an update sends that the diagram doesn't have, and the poller logs it; without it the server accepts every id. A batch is `{"web": {"up": true, "cpu": {"value": 42, "unit": "%"}}}`: a value needs no `{value}` around it unless it has a unit. A body over 1 MiB is refused.

## Reading live values

Select an Object or a Link to list its metrics, with when each last arrived. Tick one to show it, `×` removes it, and for a percentage the boxes set where amber and red start. A value older than the stale timeout turns grey.

## Poller config

The poller reads the YAML file it is given, and again whenever it changes. `examples/live/poller.yaml` is a full example.

| Key | Where | Says |
|---|---|---|
| `endpoint`, `token` | top | Mariner's update URL and its shared token |
| `interval` | top, target, metric | Seconds between readings (30); the nearest one wins |
| `timeout` | top | Seconds before a scrape or post is given up (10) |
| `id`, `host`, `port` | target | The diagram id, and where its exporter is |
| `interface` | target | Makes it a Link target: sends `bw-up` and `bw-down` for this network device (or `nic`), and only those |
| `metrics` | target | What to send. Without it: `cpu`, `ram` and every disk, or the bandwidth of a Link target |

Each entry of `metrics` is either a built-in calculation or an exporter metric sent as it is:

```yaml
metrics:
  - calculate: cpu                      # percentage busy
  - { calculate: ram, name: memory }    # percentage in use
  - calculate: disk                     # disk.<mount point> or disk.C:, for each
  - { calculate: disk, mount: "C:" }    # one drive only
  - { metric: node_load1, name: load }
  - { metric: node_hwmon_temp_celsius, labels: { chip: cpu }, name: temp, unit: C, interval: 300 }
```

The calculations read `node_exporter` or `windows_exporter` (its `cpu`, `memory`, `logical_disk` and `net` collectors). `up` is true when a target's scrape succeeds and false when it fails.

A value read less often than the diagram's stale timeout (60 s by default) looks stale between readings, so lengthen the timeout for slow intervals, with `%%{ stale-after: 600 }%%` (seconds) in the diagram's header.

## Develop

| Command | Does |
|---|---|
| `pnpm typecheck` | Type-checks every package |
| `pnpm test` | Runs the tests |
| `pnpm drive smoke` | Draws every renderer in headless Chrome and fails on errors |
| `pnpm build` | Builds the playground |

Design notes are in `docs/superpowers/specs/`.
