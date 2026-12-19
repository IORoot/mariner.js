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
pnpm poller examples/live/poller.yaml   # polls every 30 s
pnpm dev
```

Open `http://localhost:5173/?updates=http://127.0.0.1:8787/events` and put `server web` in the editor. A green dot appears within 30 s. Click the server and tick `cpu` to see its value, which needs two polls.

The server listens on `127.0.0.1:8787` and only lets the playground's pages read the stream; set `MARINER_HOST`, `MARINER_PORT` or `MARINER_ORIGINS` (comma-separated) to change that. The token is only for writing: it never goes to the browser.

Given the diagram's file (`pnpm update-server diagram.mariner`), the server names each id an update sends that the diagram doesn't have, and the poller logs it; without it the server accepts every id. A batch is `{"web": {"up": true, "cpu": {"value": 42, "unit": "%"}}}`: a value needs no `{value}` around it unless it has a unit. A body over 1 MiB is refused.

## Develop

| Command | Does |
|---|---|
| `pnpm typecheck` | Type-checks every package |
| `pnpm test` | Runs the tests |
| `pnpm drive smoke` | Draws every renderer in headless Chrome and fails on errors |
| `pnpm build` | Builds the playground |

Design notes are in `docs/superpowers/specs/`.
