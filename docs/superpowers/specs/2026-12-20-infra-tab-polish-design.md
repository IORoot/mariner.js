# Infra tab: collapsible nesting, visible Label fields, DaisyUI styling

Follows [the Infra tab design](2026-12-20-infra-tab-design.md). Three changes to the playground's Infra tab. The library and the Source are unchanged.

## Collapsing nested rows

- A Platform row that holds other Nodes gets a toggle, a DaisyUI `btn btn-ghost btn-xs btn-square` button with a chevron. It has `aria-expanded` and a label such as "Collapse Lab" / "Expand Lab".
- Collapsing a Platform hides every row beneath it, at any depth. The row stays visible and shows how many Nodes it holds in a small count badge.
- Collapsed state lives only in the tab for the session. It is **not** the diagram's Collapsed Platforms: collapsing a row doesn't change the diagram, the view state, or the Source. Keeping them apart stops a tab click from moving the camera or altering what the diagram shows.
- Collapsed state is kept while the Map changes. A Platform that is removed loses its state; a Platform that is renamed starts expanded.
- Typing in the search box shows every match, so the tree is fully open while a search is on. The collapsed state comes back when the search is cleared.
- Selecting something from the diagram or a Link opens every Platform above the selected rows, so each is visible. Keyboard: the toggle is a button and takes Enter and Space.
- Links are not nested and have no toggle.

## Label fields

- Each row's Label is a visible field: a bordered, inset box on a background one step darker than the row (DaisyUI `bg-base-200` with `border-base-300`). Its text is still rendered as formatted Markdown, as it is today.
- A field with no Label shows a muted "Add a label" placeholder, so it's clear there is somewhere to type.
- Hovering a field shows a stronger border and a text cursor. Focus uses the `primary` border colour.
- Clicking the field opens the same multi-line box as today (see "Editing Labels" in the Infra tab design). Saving, cancelling and the refusal message are unchanged.
- Metrics are not editable and are not styled as fields. The Label and, for a Node, the ID are the fields.
- The field is only as wide as it needs to be, not the full row: `width: fit-content`, with a minimum width so an empty one is still easy to click, and never wider than the row.

## Row layout

- Three columns: the picture, then the body, then a side column for a Node's fold toggle and its "N inside" count.
- The body holds the ID and Label fields side by side. In a narrow sidebar they wrap, the Label going under the ID. Under them, a Link has its `from → to`, then the Metrics.
- The Entity type is no longer shown in rows. The search box still matches it.
- In the side column, a Node's "N inside" count sits to the left of its fold toggle, on one line. A Node with nothing under it keeps an empty slot for the toggle, so the column lines up down the list.
- A Link has no side column.
- The picture, the fields and the side column are vertically centred in the row, and the text in each field is centred in its box.

## Editing IDs

- A Node's ID is an editable field, like the Label, shown in monospace bold. Click it to get a single-line box holding the ID.
- Enter or leaving the box saves, Esc cancels. An unchanged ID writes nothing.
- A save is one `rename` Edit, so every reference to the Node follows it, and one Undo step.
- A refused rename (an invalid ID, or one already in use) shows the usual message and reopens the box with the typed text, so it can be corrected.
- After a successful rename the row moves to its new ID and keeps its position. Its selection is handled as a rename is in the properties panel.
- A Link's ID is derived from its ends and has no statement of its own, so it can't be renamed and is shown as plain text.

## Collapse all

- A button above the rows, beside the search box, folds every Platform that has Nodes under it, or opens them all if they are all folded already.
- Its label says what it will do: "Collapse all" while any is open, "Expand all" when none is. It is disabled when there are no Platforms.
- It changes only the tab's fold state, as the row toggles do, and it applies while a search is typed, as the toggles do.

## Field prefixes

- Each field has its name as a prefix segment inside the field's box: `ID` for the ID, `Label` for the Label.
- The prefix is a segment at the start of the box, on a faint tint and set off from the value by a divider that runs the full height of the box. Its text is small, uppercase and muted.
- The value sits beside it in the same box. Clicking anywhere in the box, prefix included, edits the value.
- A box being edited is the one box: the value is swapped for the typing field inside it, and the prefix stays.
- A Link's ID is shown in the same box, with its prefix, but is not editable.

## Styling with DaisyUI

- The tab uses DaisyUI components rather than hand-written classes where one fits:
  - Rows are a DaisyUI `list` with `list-row` items, one list for Nodes and one for Connections.
  - The search box stays `input input-sm`, and the Connections heading is a DaisyUI `divider` with text.
  - Entity type, Link endpoints and metrics use `badge badge-ghost badge-sm` and `badge badge-outline` where they read as tags. Metric colours still come from the diagram.
  - The row toggle is `btn btn-ghost btn-xs btn-square`.
- The selected row keeps its highlight, now DaisyUI `bg-primary/15` with a `border-primary` left edge, so the look is consistent with the other tabs.
- Hand-written CSS in `style.css` for the Infra tab only remains where DaisyUI has no equivalent: the picture sizing, the rich-text Label rules and the depth indent.
- Light and dark themes both use the theme colours; no hard-coded colours are added.

## Testing

- The collapsed-rows rule is pure logic over the Map, so it goes in `infra-rows.test.ts`. One test, extended from the existing one, covers hidden descendants, the count and search-overrides-collapse.
- Layout and styling are checked by eye in the running playground, not by tests.

## Out of scope

- Persisting collapsed state, or linking it to the diagram's Collapsed Platforms.
- Editing Entity types or metrics from the tab.
- Drag to reorder or re-nest rows.
