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

A `%%{ renderer: sketch }%%` header picks how a diagram looks; the playground lists the renderers.

## Develop

| Command | Does |
|---|---|
| `pnpm typecheck` | Type-checks every package |
| `pnpm test` | Runs the tests |
| `pnpm drive smoke` | Draws every renderer in headless Chrome and fails on errors |
| `pnpm build` | Builds the playground |

Design notes are in `docs/superpowers/specs/`.
