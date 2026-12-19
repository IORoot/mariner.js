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

Needs Node 22.12 or later and pnpm.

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

## Develop

| Command | Does |
|---|---|
| `pnpm typecheck` | Type-checks every package |
| `pnpm test` | Runs the tests |
| `pnpm drive smoke` | Draws every renderer in headless Chrome and fails on errors |
| `pnpm build` | Builds the playground |

Design notes are in `docs/superpowers/specs/`.
