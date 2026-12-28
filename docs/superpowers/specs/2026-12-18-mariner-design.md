# mariner.js — Design Spec

- **Date:** 2026-12-18
- **Status:** Agreed design (grilling session); not yet implemented
- **Code-block language:** ` ```mariner `

> **Changed 2026-12-19:** there is no theme setting. Each renderer has one look (its `Theme` is internal colour data), and what were second themes are renderers of their own (`colour-pencil`, `cobalt`, `gameboy`). Read "theme" below in that sense.

## 1. Summary

mariner.js is an open-source (MIT) TypeScript library, similar in spirit to mermaid.js, that turns a text DSL written in Markdown fenced blocks into interactive diagrams of infrastructure, network and topology layouts.

The pipeline has two stages:

1. **Text → Map.** Parse the DSL, lay it out, and route links. This produces the **Map**: a renderer-agnostic, public, documented JSON model with every node positioned in integer units.
2. **Map → View.** A swappable **Renderer** draws the Map. The first renderer is `iso-pixel`: an isometric, 8-bit, retro pixel-art voxel view built on Three.js. Future renderers (for example a vibrant, futuristic smooth 3D view) consume the same Map.

The diagram can be panned, zoomed and freely rotated. Nodes link to each other and can be nested to any depth. The playground is live: editing the text updates the view, and editing in the view updates the text.

The first real-world test is documenting the author's own infrastructure.

## 2. Scope

### In v1
- The DSL, its parser, layout, link routing and the Map JSON schema.
- The `iso-pixel` renderer, with themes.
- A starter entity pack (§7).
- SVG icons placed on models.
- Embedding: the `run()` browser API, plus `markdown-it` and `remark` plugins, which cover VitePress, Docusaurus and Astro.
- A playground with two-way live editing, a performance meter and PNG export.

### Out of v1 (the model should leave room for these)
- Live data such as status and metrics, and animated traffic on links.
- Importing from Terraform, Kubernetes or network scans.
- Vendor icon packs (AWS, Azure and so on). These come later as extension packs.
- VS Code and Obsidian integrations. These come later as thin wrappers.
- SVG export.
- Manual resizing of containers.
- **Distribution and packaging details:** deferred, still undecided (see §16).

## 3. Core Concepts (glossary seed)

| Term | Meaning |
|---|---|
| **Source** | The DSL text inside a ` ```mariner ` block. It is the single source of truth. |
| **Map** | The parsed and laid-out model: nodes, links, containment, integer unit positions and sizes, and routed link paths. It is renderer-agnostic, public JSON, and validated with Effect `Schema`. |
| **Unit** | The base measure. 1 unit = 1 voxel = 8 screen px at default zoom in `iso-pixel`. All positions and sizes are integers. Other renderers may scale a unit, but never rearrange the layout. |
| **Entity type** | A renderer-agnostic definition (`server`, `database`…): footprint and height in units, link anchor points, icon slots, and colour roles. |
| **Skin** | A renderer-specific appearance for an entity type, such as a voxel model for `iso-pixel`. A missing skin falls back to a labelled generic box. |
| **Renderer** | A drawing technique plus its code (`iso-pixel`, a future `iso-3d`, `topdown-2d`). |
| **Theme** | Settings within a renderer: palette, colour-role mappings, background, outline. |
| **View state** | The camera (pan, zoom, yaw) and which containers are collapsed. Owned by the shared view layer, not the renderer. Temporary unless saved. |
| **Container** | A node that holds other nodes (region, VPC, subnet, rack, cluster…), drawn as a platform. |

## 4. DSL

### 4.1 Shape
```
%%{ renderer: iso-pixel }%%
%% comments start with %%

cloud internet "Internet"

region eu-west "EU West" {
  vpc main {
    server web1 "Web" [icon: nginx on front]
    server api  "API" [right-of: web1, gap: 2]
    database db "Postgres" [below: api, color: blue]
    cache redis [nudge: -1,0]
  }
}

internet --> web1 : HTTPS
web1 <--> api
api ==> db : 5432
api -.-> redis
```

- Statement form: `<entity-type> <id> ["label"] [attributes] [{ children }]`.
- Node IDs are **unique across the whole diagram**. Links connect any two nodes at any nesting depth by ID.
- Attributes go in `[ ... ]` on nodes and links.
- An optional header `%%{ ... }%%` holds the renderer, theme, and saved camera.

### 4.2 Placement (all in units)
Coordinates are `x,y` on the ground plane, measured from the parent's corner. `z` is elevation. Directions (left, right, up, down) refer to the **default 45° view**, not the current camera.

| Attribute | Meaning |
|---|---|
| `at: x,y` | Absolute within the parent. Pins the node; auto-layout works around it. |
| `right-of / left-of / above / below: id` | Relative placement, with an optional `gap: n`. The default gap is 4 units, which leaves room for a cable. |
| `nudge: dx,dy` | Shift from the auto-layout position. |
| `z: n` | Raise off the floor. |

Placing a node relative to a node in a **different container** is an error.

### 4.3 Links
| Syntax | Meaning |
|---|---|
| `a --> b` | one-way |
| `a <--> b` | two-way |
| `a --- b` | undirected |
| `a -.-> b` | dashed (optional or async) |
| `a ==> b` | thick (primary or high bandwidth) |
| `: label` | label on any link |
| `[color: red]` | link colour |

### 4.4 Other attributes
- `color: <name or hex>` sets the primary colour role. `color.<role>: <value>` sets a specific role.
- `icon: <name or path or url> on <slot or face>`. Can repeat. `[crisp]` opts out of pixelation.
- `collapsed` sets the initial collapsed state of a container.

### 4.5 Parser requirements
- Produce precise errors with line, column and a readable message.
- Record **exact source positions** for every node, attribute and link. View edits need these to make targeted, formatting-preserving text changes (§10).

## 5. Layout and Routing (`core`)

1. **elkjs** produces the initial layout on the 2D ground plane, using layered layout, hierarchy support and right-angle routing.
2. The result is snapped to whole units.
3. Manual overrides are applied: `at`, relative placement, `nudge`, `z`.
4. Affected links are re-routed.

**Containers** grow to fit their children plus 4 units of padding. A container is a 1-unit-thick slab, and each nesting level sits 1 unit higher.

**Collapsed containers** become a single block about the size of an entity, with a label and a child-count badge. Links into them attach to the block's edge. Links that are entirely internal are hidden.

**Links** are right-angle cables on the unit grid, running along the ground and avoiding entities. They rise and drop over platform edges when crossing nesting levels, and directional ends get an arrowhead pixel. Straight or arc styles may come later as an option per link.

**Layout stability** while typing:
- Wait about 150 ms after the last keystroke, then re-parse and re-layout.
- Pass previous positions to the layout so untouched nodes stay where they were.
- Animate moved nodes over about 250 ms.

**Re-layout** runs a fresh full layout. It can be triggered manually with a button, or run automatically every 3s, 5s, 10s, 30s or 1 min. An automatic re-layout waits while the user is dragging, has a selection, or is typing. Nodes pinned with `at` never move.

## 6. Renderer Architecture

### 6.1 Contract (every renderer)
A renderer receives the **Map**, the **view state** and a **theme**. It implements:
- `mount(el)`, `update(map, viewState, theme)`, `dispose()`
- `setCamera / getCamera`: pan, zoom and yaw as plain numbers
- `exportPng()`
- Events: clicks and hovers reported as **node and link IDs**

Collapse and expand state lives in the shared view state, so every renderer behaves the same. Switching renderer keeps the camera and collapse state.

### 6.2 `renderer-three-base` (shared by Three.js renderers)
- **Camera controls:** an orthographic camera at a fixed isometric tilt (about 35.26°) with free spin around the vertical axis. Pan and zoom work with mouse, trackpad and touch. A reset button returns to the default 45° view. A tilt range is optional, locked by default.
- **Label overlay:** a crisp layer at full screen resolution with a pixel-style font. Labels follow their node and fade out when crowded, except one that the text positions or offsets itself, which always shows. A node without a label shows its id. The font is the pixel stack at 11 px: Courier New, then Verdana, both installed fonts; no file is bundled and no CDN. (Originally Departure Mono, bundled; dropped 2026-12-25.)
- Picking (click and hover detection) and PNG export.
- The performance meter (§11).

### 6.3 `iso-pixel` (first renderer)
- Entities are **voxel models**.
- The scene renders at a **low internal resolution** and is scaled up with **nearest-neighbour** filtering (no smoothing).
  - One rendered pixel is **2 CSS px** (rounded to a whole number of device pixels), so the internal resolution is half the view's CSS size and 1 unit is 4 rendered px at default zoom. Zooming changes what a pixel covers, never its size.
  - The **1px outline** is a post-process: the scene is drawn into a low-resolution target with a depth texture, and any pixel lying at least 0.75 units (or 3 pixels' worth, if more) behind one of its four neighbours is painted the theme's outline colour. It falls just outside each silhouette. Faces that only touch in depth, such as a model's base on a platform, get no line.
  - Flat shading stays inside the palette: each theme lists the next darker colour of each entry (`shades`), used for the two visible side directions.
- **Cables are flat lines with no depth.** Each is a flat ribbon lying on the ground or a platform top, unlit, with no side faces. A vertical leg is a flat ribbon in a plane facing the camera, so the climb still shows. Arrowheads are flat triangles, 0.5 units by default. The default line thickness is 0.1 units; legacy `thick` lines remain 0.5 units wide. Dashed lines have clear gaps.
- Colours are limited to the theme palette, with flat lighting and a 1-pixel dark outline.
- Default theme: **PICO-8 16-colour palette** on a dark background. Other themes are swappable (`gameboy`, custom).

## 7. Entities

### 7.1 Entity types (in `core`, renderer-agnostic)
Each entity type defines:
- footprint and height in units
- link anchor points
- named **icon slots**: rectangles in units on a face (`top`, `front`, `left`, `right`, or custom like `screen`)
- **colour roles** (`body`, `accent`, `light`…)

### 7.2 Skins (per renderer)
`iso-pixel` skins are voxel models, either imported from MagicaVoxel `.vox` or written as compact JSON voxel grids. Their colour slots map to colour roles.

### 7.3 Packs and registration
Entity types and skins ship as **packs**, registered from JavaScript with `registerEntities(pack)`. The DSL can only *pick and tweak* entities (colour, label, size variant, icons). It cannot define new models.

### 7.4 Starter pack (`entities-basic`)
- **Compute:** server, VM, container, function
- **Data:** database, cache, storage bucket, queue
- **Network:** load balancer, firewall, router, switch, gateway, DNS, CDN
- **Edges:** internet/cloud, user/client device, laptop, phone
- **Containers:** generic zone/platform, with region, VPC, subnet, rack and cluster as named variants

## 8. Colours

Colour can be customised at three levels:
1. **Palette:** a theme defines a named list of colours of any length. Users can define their own or override single entries.
2. **Entity type defaults:** the theme maps colour roles to palette entries, for example `database.body = blue`.
3. **Per node:** `[color: …]` or `[color.<role>: …]` in the DSL.

In palette-based renderers like `iso-pixel`, a hex value snaps to the nearest palette colour unless the theme allows any colour. Smooth renderers use exact values.

## 9. Icons

- Icons go into an entity's icon slot. If the entity has no slots, the faces `top`, `front`, `left` and `right` still work, and the icon is centred on that face.
- Icons stay painted on the model as it rotates.
- By default, SVGs are **turned into pixels at the voxel resolution and limited to the palette**. `[crisp]` keeps them sharp.
- Sources:
  - a named registry, `registerIcons({ name: svgString })`
  - paths or URLs in the DSL
- SVGs are **always drawn as images, never inserted into the page as SVG markup**, so scripts in untrusted SVGs can't run.
- Pages embedding diagrams can turn off loading icons from URLs.

## 10. Editing (two-way, live)

- The Source is the single source of truth.
- Edits made in the view become **small, targeted text changes** that keep the user's formatting and comments. The text is then re-parsed as normal.
- Undo and redo use the editor's own history.

**Edits available in the view in v1:**
- Move by dragging, snapping to whole units.
- Add from an entity palette, including dropping into a container to nest.
- Link by dragging from one node to another, then picking the link type.
- Delete.
- Edit properties in a side panel: label, colour, icons, collapsed.
- Rename an ID, which also updates every link that references it.

**What dragging writes:** `[at: x,y]` by default. If the node uses relative placement and the drag still fits it, the relative placement is kept and only `gap` changes or a `nudge` is added. Dragging clearly away from the anchor node replaces it with `at`.

**View state** (camera, collapse clicks) does not change the text. A "save view" button writes the camera into the header and `[collapsed]` attributes into the Source.

**Interaction:**
- Hovering shows a pixel-style tooltip with type, ID, label and links.
- A single click selects.
- Double-clicking a container collapses or expands it.
- Selecting a node highlights its links and the nodes they connect to.
- Embedded diagrams are **read-only by default**: pan, zoom, spin, hover and collapse still work. Editing is opt-in with `editable: true`.

## 11. Performance Meter

A toggleable overlay (key `P`) in `renderer-three-base`. It is off by default, in the playground (since 2026-12-28) and when embedded; in the playground the choice is kept. It shows:
- FPS and frame time, with a small history graph
- nodes, links and labels on screen against the totals in the diagram
- Three.js draw calls and triangle count
- CPU time per frame
- GPU time per frame where the browser supports measuring it (Chrome and Edge), otherwise "n/a"
- memory use (Chrome only)
- how long parsing and layout took on the last update

**Target:** diagrams of about 300 nodes render smoothly. WebGL2 only.

## 12. Errors

- Parse and layout errors carry the line, column and a readable message.
- In the playground: errors are underlined in the editor, and the **last diagram that worked** stays on screen.
- When embedded: a broken diagram shows a pixel-style error box in place of the diagram and never throws an exception.

## 13. Embedding

- `run()` scans the page for ` ```mariner ` blocks and renders them, as Mermaid's `run()` does. Plain `render()` and `parse()` functions return Promises and results.
- `markdown-it` and `remark` plugins.
- Renderer and theme can be set in the diagram header or in the embed settings. The embed settings win.

## 14. Code Structure and Tooling

- One repository with several packages: **pnpm, Vite, Vitest, strict TypeScript**.
- Packages:
  - `core`: DSL parser, Map schema, layout, routing, entity types, the text-edit engine. **No Three.js.**
  - `renderer-three-base`: camera, labels, picking, PNG export, performance meter.
  - `renderer-iso-pixel`: the first renderer.
  - `entities-basic`: entity types plus `iso-pixel` skins.
  - `mariner`: the bundle with `run()`, `render()` and `parse()`, plus the Markdown plugins.
  - `playground`: CodeMirror 6 editor, live view, renderer and theme picker, PNG export, URL sharing with the text compressed into the address.
- **Effect** ([effect.website](https://effect.website/)) is used throughout `core`:
  - `Schema` for the Map JSON
  - typed errors for parse, layout and entity-not-found failures
  - services for the entity and icon registries
  - `Effect` for the async steps: loading icons and `.vox` files
- **The public API is plain TypeScript and Promises.** Users don't need to know Effect.
- The Three.js frame loop is ordinary code. Effect only manages setting up and tearing down the renderer and loading its assets.

## 15. Testing Rules (project-wide)

- **Few, fast, high-value tests.** No screenshot or browser tests.
- Tests mainly go through the public API:
  - a small set of example diagrams, checked as Map JSON snapshots (text in, Map out)
  - text-edit tests for view editing (text in, edit, text out)
  - a few targeted tests for tricky logic (routing, text edits)
- **Prune continuously:** extend or rewrite an existing test before adding a new one. Delete tests that no longer earn their keep.
- **Run selectively:** each package is its own Vitest project. `vitest --changed` is the default during development. The full suite runs only before a release or in CI.
- These rules go into the repo's `CLAUDE.md`.

## 16. Open Questions

- **Distribution:** npm and ESM output, the CDN script tag, and loading Three.js and elkjs only when needed. Deferred ("not yet").
- Default spacing between nodes, and default `gap` values.

## 17. Next Steps

1. Write a domain glossary from §3.
2. Prototype the `iso-pixel` look: low-resolution render, outlines, a voxel server model with a pixelated SVG icon.
3. Build `core`: grammar and parser with source positions, then the Map schema, then elkjs layout with snapping and overrides.
