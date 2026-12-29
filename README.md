# mariner.js

![Mariner.js 0.8.0](https://img.shields.io/badge/Mariner.js-0.8.0-e03a2f) <!-- versions -->

Isometric infrastructure diagrams with live data, from code.

**[Try it in the playground](https://marinerjs.com/playground/)** (nothing to install) · [Docs](https://marinerjs.com) · [npm](https://www.npmjs.com/package/mariner-js)

![A homelab drawn in 3D: a firewall, a web server, a Postgres database and backups, with live CPU, memory and disk values in green, amber and red](docs/images/homelab.png)

This text draws that diagram. The CPU, memory and disk values are sent to it while it is on screen:

```mariner
cloud internet "Internet"
zone home "Homelab" [below: internet, gap: 8] {
  firewall fw "Firewall"
  server web "Web server" [below: fw, gap: 14]
  database db "Postgres" [right-of: web, gap: 14]
  nas backup "Backups" [right-of: fw, gap: 14]
}
internet --> fw
fw --> web : HTTPS
web --> db
db -.-> backup : nightly
```

To put diagrams on your own page, run `npm install mariner-js` and follow the [quick start](https://marinerjs.com/quick-start/browser).

## Feedback

Mariner is new, and hearing where you got stuck is the most useful thing you can send. [Report a problem or an idea](https://github.com/IORoot/mariner.js/issues/new/choose), or [ask a question and show what you drew](https://github.com/IORoot/mariner.js/discussions).

## Run the playground on your machine

Needs Node 22.18 or later and pnpm.

```sh
pnpm install
pnpm dev
```

## Run it with Docker

Needs Docker, and nothing else.

```sh
docker compose up
```

Open http://localhost:8800. MCP is on port `8801` and the command that connects Claude Code is in the output. Live data is on port `8802` once you switch it on in Settings. `.mariner` files are in `diagrams/`. The ports are open to your computer only; leave them that way, since the container treats your browser's Docker address as your own machine (`MARINER_TRUSTED_ADDRESS`). Run `docker compose up --build` after updating your clone.

## Connect an AI (MCP)

`pnpm dev` also serves MCP (Streamable HTTP) on port 5180, and prints the command that connects Claude Code:

```sh
claude mcp add --transport http mariner http://localhost:5180/mcp --header "Authorization: Bearer <token>"
```

A connected AI can list, read, create and edit `.mariner` files in `diagrams/` at the repo root, and ask for the syntax and the Entity types, Icons and Renderers there are. It can also read and change the Source in the playground tab you focused last: the change shows at once, is one step to undo, and is listed in History. It can open a file in that tab, and save the tab's Source to a file; nothing is synced by itself. It can take a picture of the diagram in the tab, set the Camera, focus it on a Node, select a Node or Link, collapse and open Platforms, switch Renderer and ask for a Re-layout. While a tab can be driven it shows an **AI** button, which flashes on each change; click it to disconnect that tab until you reload it. It can't write Source that doesn't parse or has changed since it read it, delete a file, or reach anything outside that folder.

| Variable | Sets | Default |
|---|---|---|
| `MARINER_MCP_TOKEN` | The token a client must send | Made on first run, kept in `~/.config/mariner/mcp-token` (or under `XDG_CONFIG_HOME`), readable by you only |
| `MARINER_MCP_PORT` | The port; set, it can't be changed in Settings | The port chosen under Settings → MCP, else `5180` |
| `MARINER_MCP_HOST` | The address listened on; `0.0.0.0` lets other machines connect | `127.0.0.1` |
| `MARINER_MCP_DIR` | The diagrams folder; a relative path starts at the repo root | `diagrams` |

The port serves only MCP, and refuses requests from web pages (those with an `Origin`). Tabs connect by themselves, without the token, to the playground's own server, which only lets in its own page, opened on this machine. The Settings panel's MCP section, which can show the token, is kept to this machine in the same way. A tunnel or reverse proxy to the playground's port (not the MCP port) makes whoever uses it look as if they are on this machine, so don't put one there. Another account or program on this machine can still fake those headers and read the token. The playground page stays on this machine, and a built playground has no MCP.

To connect from another machine, set `MARINER_MCP_HOST` to `0.0.0.0` and use this one's address in place of `localhost`. The server speaks plain HTTP, so **the token travels unencrypted** unless you put your own HTTPS tunnel in front of it. Anyone who has the token can read, add and change diagrams.

## Use it on a page

`render(source, element)` draws one diagram, from its text or from a map that `parse()` made, and `run()` draws every `mariner` block on the page. There are plugins for remark (`mariner-js/remark`) and markdown-it (`mariner-js/markdown-it`).

A label may run to several lines (`\n`) in Markdown or HTML; the HTML is limited to formatting. Attributes set how it looks, and `href` makes it a link:

```mariner
server web "**Web**\n<span style='color:red'>primary</span>" [text-size: 14, text-color: #fff, text-bg: #2255cc, text-font: sans, text-padding: 6, href: https://example.com]
```

`opens: "Shop code"` makes a label open another diagram, so that infrastructure, the software stack on it and the code in that can each be a diagram of their own. In the playground it opens the saved diagram of that name, or the template; on your own page, listen for it: `view.on("open", (name) => ...)`. The "LAMP stack" and "Shop code" templates open each other.

The `flat-` shapes are those of [Mermaid's flowcharts](https://mermaid.js.org/syntax/flowchart.html), lying on the ground and extruded a little: `flat-diamond`, `flat-document`, `flat-cylinder` and the rest, 52 in all. The label is written on top, and wraps inside the shape's `size`; `text-style: standard` or `callout` floats it as for other objects.

`text` is an object that is only words, lying on the ground at the diagram's angle: a heading over an area, or a note beside something. Its label is what it says. The words wrap inside its `size` (16x6 units if not given), and what doesn't fit is left out, with an ellipsis to say so. With `href` or `opens` the whole text is a link: a click follows it, except that where the diagram can be edited the first click selects the text and another, with nothing else selected, follows. Labels' attributes apply to it, except `text-position` and `text-offset`; without `text-color` its colour is one that can be read on what it lies on, and it has no background unless `text-bg` gives it one:

```mariner
text note1 "**Remember**\nback up nightly" [size: 20x8, text-color: navy]
```

Software (`mysql`, `nginx`, `docker-engine`) and what code is made of (`php-class`, `go-goroutine`) can hold other things. Put something in one and it becomes a platform with its own model small in the corner:

```mariner
mysql db "MySQL" {
  database shop "shop"
}
```

Colours of text, backgrounds and lines may carry an opacity (`#2255cc80`), and an object takes `opacity: 0.5`. What moves along a line takes `traffic-color` and `traffic-opacity`. A link may take an `id` (`a -> b [id: wan1]`), unique across the diagram like a node's id.

The header sets the same for every label (`%%{ text-size: 14, text-bg: #00000080 }%%`); a label's own attributes win.

`text-position` puts a label at the `top`, `bottom`, `left`, `right` or `center` of its object, and `text-offset: x,y` shifts it (right and down are positive).

`text-style: callout` gives a label a rounded box, set a little above its object with a dotted line joining the two; `standard` is the plain box; `on-shape` (the default) writes it on a `flat-` shape, and is `standard` on anything else. The Settings panel's Labels section sets it for every label. `text-line-length` sets how long a callout's line is, in px (24 if not given). A length you give is kept even where labels then overlap; without one, a crowded callout moves higher to stay clear.

`live-template` lays out the live values under a label's name in your own HTML. It can be set in the Header and on a node or link, or typed as plain HTML in the Settings and Properties panels:

```html
<table>{{#metrics}}<tr><td>{{label}}</td><td>{{value}} {{unit}}</td></tr>{{/metrics}}</table>
```

`{{cpu}}` is a metric's value and unit; `{{cpu.label}}`, `{{cpu.value}}`, `{{cpu.unit}}` and `{{cpu.colour}}` are its parts; `{{#cpu}}…{{/cpu}}` shows its contents only when `cpu` has a value; `{{#metrics}}` repeats for each ticked metric, and `{{#percent}}` inside it shows only for percentages. A drive is its own metric, named by its mount, as in `{{disk./}}`. With no template, values are drawn as bars. Naming a metric shows it, ticked or not. In the Source the value is a quoted string, with `\n` for a new line, `\q` for a double quote and `\\` for a backslash. Label HTML may use tables, SVG shapes, `<style>` (which stays inside its label), `class`, `id` and layout CSS; scripts, images and other loaded media, forms, `url()`, positioning and negative margins are removed. A PNG or PDF leaves out borders and SVG.

`text-padding` takes one to four numbers in CSS's order: `4`, `4,8` or `8,3,6,1`.

`text-font` is `pixel`, `sans`, `serif`, `mono` or a font the page has loaded. Nothing is bundled: a font shows only where it is installed or loaded, and falls back to sans-serif elsewhere. In Chromium the font menus can list the fonts installed on your machine: choose "Load installed fonts…" and allow it once. Lines take the same attributes: `a --> b : label [text-size: 14]`.

A `%%{ renderer: minimal }%%` header picks how a diagram looks; the playground lists the renderers.

## Connections

A connection is `from operator to`, with an optional `: label` and `[attributes]`. Either end may be a ground point, `x,y`, which joins to nothing.

| Operator | Draws |
| --- | --- |
| `-->` | a solid line with an arrow at the end |
| `<-->` | an arrow at both ends |
| `---` | a plain line |
| `-.->` | dashed, with an arrow |
| `==>` | thick, with an arrow |

```mariner
server web
database db
web --> db : queries [color: blue, thickness: 0.2]
db -.-> 20,10 : "spare uplink"
```

`color`, `line: solid|dashed`, `thickness: <units>` and `arrowheads: none|start|end|both` set how a line looks, and each wins over its operator. `traffic: pulses|comet|gradient|dashes|packets|chevrons|dots|pixels|none` sets what moves along it, with `traffic-color`, `traffic-opacity` and `traffic-width`. `outline: none` turns off the border some renderers draw round a line, and `outline-color` and `outline-opacity` set that border's colour and how solid it is, in whichever renderer is drawing.

### Ends

Each end of a connection has its own shape, colour and size, so one end can differ from the other:

```mariner
server web
database db
web --> db [start-head: circle, start-head-color: red, start-head-size: 0.6, end-head: diamond-open, end-head-color: blue, end-head-size: 1.2]
```

`start-head` and `end-head` take `none`, `arrow`, `open`, `triangle` (hollow, for inheritance), `diamond`, `diamond-open`, `circle`, `circle-open`, `square`, `square-open`, `cross`, or one of the entity relationship markers `one`, `only-one`, `zero-or-one`, `many`, `one-or-many` and `zero-or-many`. `start-head-color` and `end-head-color` take a colour name or hex, and without one a head takes the line's colour. `start-head-size` and `end-head-size` are in units; `arrowSize` sets both ends at once, and an end's own size wins. A shape written on an end wins over `arrowheads` and over the operator. The point of a head is always exactly on the end of the line, and a head is never less than twice as long as its line is wide.

### Entity relationships

Mermaid's [entity relationship operators](https://mermaid.js.org/syntax/entityRelationshipDiagram.html) draw the same markers: a left marker, `--` for a solid line or `..` for a dashed one, and a right marker.

```mariner
database customer
database order
database item
customer ||--o{ order : places
order ||--|{ item : contains
```

| Left | Right | Means |
| --- | --- | --- |
| `\|o` | `o\|` | zero or one |
| `\|\|` | `\|\|` | exactly one |
| `}o` | `o{` | zero or more |
| `}\|` | `\|{` | one or more |

Mermaid's entity boxes with attribute tables, and its word forms such as `one or more`, are not supported: use a node for the entity and these operators for the lines.

## Levels and layers

One diagram can hold several floors, buildings or concerns. A `level` has its own nodes and links, and a `layer` is one set of links over its level's nodes. One layer of one level is shown at a time; pick another from the stack of plates bottom right.

```mariner
level "Building 1" {
  switch sw
  server web
  layer "Network" {
    sw --> web
  }
  layer "Power" {
    web --> sw
  }
}

level "Building 2" {
  server backup
}
```

A layer lists only links: nodes are declared under their level, and a link outside any layer shows on all of them. Ids are unique across levels. In the playground, the Infra tab, edits and exported pictures are of what is on screen, and share links and saved diagrams carry every level. Try the "Office building" template.

### Drawing and moving connections in the playground

Drag a connection from the Connections section of the Library onto the ground: it lands 8 units long, centred under the drop. Drag from an object to draw one from it. The setting "Draw on the background" under Connections in the Diagram settings is off until you turn it on; with it on, clicking empty ground starts a line and a second click ends it, or press, drag and release if you switch on "Press-drag-release". Select a connection to change its label, line, heads and traffic in the properties panel. A straight connection with both ends on the ground moves as a whole when you drag its middle; its ends, and the corners of any other connection, are dragged by their handles.

## Live values

### In the local playground

Under `pnpm dev`, switch on **Settings → Live data → Update server**. The dev server runs the update server on `127.0.0.1:8787` with the token `dev-token` (both can be changed while it is off), and the open diagram receives what arrives. The switch is remembered in `~/.config/mariner/live.json`, so it comes back with the next `pnpm dev`. Then start the poller, which is separate.

To show a Mac on the Nomad template, with `node_exporter` installed:

```sh
node_exporter --web.listen-address=127.0.0.1:9100
cd ../mariner-poller && pnpm poller examples/poller-nomad.yaml
```

Load the template, select **Laptop** or its Wi-Fi link, and tick the values to show. The playground remembers the ticks.

### On its own

Elsewhere, run the reference server with `MARINER_TOKEN=<token> pnpm update-server diagram.mariner`. It takes updates at `/update` and streams each one it accepts to open pages, which apply it with `connectUpdates(view, url)`. It keeps nothing, so a page shows values from the next update after it connects.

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
| `pnpm drive sheet` | Pictures every catalogue type in every renderer, to check models by eye |
| `pnpm build` | Builds the playground |

Design notes are in `docs/superpowers/specs/`.

## License

[MIT](LICENSE)
