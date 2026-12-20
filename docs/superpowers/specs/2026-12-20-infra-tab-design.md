# Infra tab

A fifth sidebar tab in the playground, **Infra**, listing every Node and Link in the diagram as rows. Rows can be searched, selected (which highlights exactly those things) and have their Labels edited.

The tab is playground only. The library gains just what it needs.

## Rows

- **Nodes** come first, as a tree under their Platforms, in Source order within each level. An Object on several Platforms appears once, under its Home.
- **Links** follow in a "Connections" section, in Source order.
- A row may run to several lines, as the sidebar is narrow.

| Row | Shows |
|---|---|
| Node | picture, Entity type, id, Label, Metrics |
| Link | line sample, id, `from → to`, Label, Metrics |

- The Label is shown in full and formatted. It is left blank if none was written, not filled with the id.
- A Loose end shows its spot in place of an id.
- Anything inside a Collapsed Platform is still listed.
- The rows follow the Map on screen. While the Source has an error, they stay as they were, as the diagram does.

### Pictures

- A Node's picture is of that Node: its type, colours, icons and size, in the current Renderer. A Platform is pictured empty.
- It uses the Source's colours, so an Object that is down is not pictured red.
- Identical-looking Nodes share one picture.
- One off-screen view takes them all, one after another, as the Library's does (browsers allow few WebGL canvases). The two share that code. Rows appear at once and pictures fill in.
- A Link's sample shows its colour, line style and arrows. It needs no WebGL.

### Metrics

- Every Metric received for the id is shown, including those hidden on the diagram, with its unit and the colour the diagram would give it, grey when Stale.
- They update as values arrive and as they go Stale.
- A row with none shows nothing extra.
- Values reach the playground only as they do today (`?updates=`).

### Search

A box above the rows filters by id, Entity type or Label, ignoring case. A matching Node's Platforms stay listed so the tree reads. A selected row that is filtered out stays selected.

## Selecting

- Click selects a row, ⌘-click (Ctrl) adds or removes one, Shift-click selects the range from the last clicked. Nodes and Links mix freely.
- A selection made from rows lights **only** the things named; everything else fades. A Link doesn't light its end Nodes, Nodes don't light the Links between them, and a Platform doesn't light what stands on it.
- Clicking in the diagram behaves as it does today, including ⌘-click and drag-select, which go back to today's highlighting and drop any selected Links.
- Selecting in the diagram selects the matching rows and scrolls to the first. Only what was picked is marked, not the neighbours the diagram also lights.
- Selecting a row leaves the camera alone. It opens any Collapsed Platform hiding the item (for a Link, hiding either end).
- Double-click pans and zooms to a Node, or to a Link's `from` Node.
- A single selection opens the existing properties panel.
- After a Delete, a Link that takes over a deleted Link's default id is not selected.
- With rows selected, Delete removes all of them as one Undo step, and the arrows move the selected Nodes, ignoring Links. Neither fires while typing in a Label or the search box.

## Editing Labels

Labels are the only thing edited in rows, one at a time. There is no bulk set.

- Click the Label (or the blank space for it) to get a multi-line box holding the raw text.
- Enter or leaving the box saves, Shift-Enter adds a line, Esc cancels. An empty box removes the Label.
- A save is one Edit (`label` for a Node, `restyle` for a Link) and one Undo step.
- If the Source has an error or is ahead of the diagram, the save is refused with the usual message and the box keeps the typing.
- A live update or redraw must not replace a box being typed in.
- A Link's default id is positional. If a redraw removes or renames what a box is for, or leaves its id possibly meaning another Link, the box stays with its text and a message, and saving is refused. Esc discards it.

## Library changes

### Selecting mixed things, lit alone

`group` holds Node ids only, and `highlighted` always adds neighbours. Added:

- `View.pick(refs: readonly ElementRef[])`: selects exactly these. One ref sets `selection`; several set `group` (Nodes) and the new `ViewState.groupLinks`. Either way `ViewState.alone` is set. Refs not on show are dropped. Fires no click.
- `highlighted` returns just the picked ids when `alone` is set. `Renderer.setSelection` is given what it needs to do so, so every renderer agrees.
- Any other way of selecting clears `alone` and `groupLinks`. `setSelection`, `select` and `setGroup` behave as before.
- `alone` doesn't change which handles or panel a single selection gets.

### Deleting mixed things

The `delete` Edit's `also` may name Links as well as Nodes. A Link's default id counts statements between the same pair, so all selected Links are removed against the original Map before any Node is. A Link that also goes with a deleted Node is removed once.

### Link colours

`linkColours(map, link, options)` gives the CSS colours of a Link's line and of the background it is drawn on, as the diagram's Renderer would, for the row's line sample.

### Telling the host

- `View.on("select", …)` fires whenever what is selected changes, however it changed (click, drag-select, keys, `select`, `pick`, a redraw that removed something). The playground's current per-event wiring moves to it.
- `View.metrics(id)` returns every Metric of an id with its drawn value, shown or not.
- `View.on("live", …)` fires when values arrive, are removed or go Stale.

## Testing

Extend existing tests; no screenshot tests.

- Core: `pick` lights only what it names, and a diagram click restores neighbours.
- Core: one `delete` of mixed Nodes and Links, including two Links between the same pair.
- Playground: the pure function from Map to rows (tree order, Home, search).
- `pnpm drive smoke` after the renderer change, and a `pnpm drive` run through the tab.

## Out of scope

Editing anything but Labels, bulk editing, sorting by column, and putting the tab in the `mariner` library.
