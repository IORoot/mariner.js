# Infra tab as a table

Status: ready-for-agent

Terms are those of `GLOSSARY.md`. Replaces the row layout, the tree and the "labels only" editing of `2026-12-20-infra-tab-design.md`; everything else there (pictures, search, selecting) still holds.

## Problem Statement

The Infra tab packs each Node and Link into a block of prefixed fields, badges and metric chips. Values can't be compared down a column or sorted, and most of each row is furniture: field prefixes, "5 inside" badges, indenting.

## Solution

Two flat tables, Nodes then Connections, with a named column for each thing and one for each metric. Columns can be switched on and off and sorted. ID and Label are edited in the cell. The whole tab scrolls both ways.

## User Stories

1. As a playground user, I want every Node on its own row of one flat table, so that I can read them as a list.
2. As a playground user, I want Platforms to have rows like any other Node, so that nothing is left out.
3. As a playground user, I want the columns named in a header, so that cells need no prefixes.
4. As a playground user, I want each Node row to start with its picture, ID and Label, so that I can tell what it is.
5. As a playground user, I want an "Inside" column naming each Node's Home, so that I still see where it is without nesting.
6. As a playground user, I want no "inside" count badges or fold arrows, so that the rows stay clean.
7. As a playground user, I want a column for each metric that has arrived, so that I can compare `cpu`, `ram`, disks and uptime down a column.
8. As a playground user, I want a new metric's column to appear by itself, so that I need not set it up.
9. As a playground user, I want a blank cell where a row has no such metric, so that nothing is implied.
10. As a playground user, I want values coloured as on the diagram and grey when stale, so that the two agree.
11. As a playground user, I want a "Columns" menu to switch any column on or off, so that I see only what matters.
12. As a playground user, I want my column choices remembered, so that they survive a reload.
13. As a playground user, I want the table's columns to be independent of the ticks that show values on the diagram, so that one doesn't clutter the other.
14. As a playground user, I want `bw-up` and `bw-down` off to begin with, so that the speeds `↑` and `↓` are not doubled.
15. As a playground user, I want to sort by any column, ascending or descending, so that I can find the busiest or fullest.
16. As a playground user, I want a third click on a header to restore the diagram's order, so that sorting is easy to undo.
17. As a playground user, I want blank cells last in either direction, so that real values are together at the top.
18. As a playground user, I want the sort remembered, so that it survives a reload.
19. As a playground user, I want rows sorted by a live value to re-order as readings arrive, so that the order stays true.
20. As a playground user, I want rows to hold still while I am editing a cell, so that the box doesn't move under me.
21. As a playground user, I want to edit a Node's ID or Label by clicking its cell, so that renaming is direct.
22. As a playground user, I want to edit a Link's ID or Label the same way, so that I can name a connection for the poller.
23. As a playground user, I want a refused ID (taken or not allowed) to say why and keep my typing, so that I can correct it.
24. As a playground user, I want every other cell read-only, so that live values and facts can't be overwritten.
25. As a playground user, I want Connections in their own table below, with "From" and "To" columns, so that I can scan and sort either end.
26. As a playground user, I want the tab to scroll left, right, up and down, so that any number of columns fits.
27. As a playground user, I want the header, and in a wide enough sidebar the picture and ID, to stay in view while scrolling, so that I know which row and column I am reading without a narrow sidebar being covered.
28. As a playground user, I want clicking, ⌘-clicking and Shift-clicking rows to select as before, ranging over the order on screen, so that nothing I rely on changes.
29. As a playground user, I want search to filter both tables, so that I can narrow them.
30. As an operator, I want the poller to report each machine's uptime, so that there is something to put in an uptime column.

## Implementation Decisions

- **Rows** (the playground's pure Map-to-rows function): Nodes are a flat list in Source order, each with its Home. The tab's own folding, `holds` counts and "Collapse all" go. Search keeps only the rows that match.
- **Columns**: a pure function from the rows and their metrics to each table's columns. Nodes: picture, ID, Label, Inside, then metrics. Connections: picture, ID, Label, From, To, then metrics. Metric columns come in the order `up`, `uptime`, `cpu`, `ram`, then the rest by name; for Links `↑`, `↓`, `bw-up`, `bw-down` first. A column exists while any row of its table has that metric, whatever the search says.
- **Sorting**: a pure function. Numbers by value; text by the reader's locale with numbers inside it compared as numbers; booleans as yes and no; blanks last. Equal cells keep Source order. Each table has its own sort.
- **Columns menu**: one button listing both tables' columns. Picture and ID can't be switched off. Choices are kept in the browser by table and column name; a column not mentioned is on, except `bw-up` and `bw-down`.
- **Link ID**: the `rename` Edit works on a Link too, writing or replacing its `[id: …]`. It is refused, as a Node's is, if the id is taken or not a valid id.
- **Poller** (`mariner-poller`): a new `uptime` calculation from `node_boot_time_seconds` or `windows_exporter`'s boot time, sent as text `<days>d <hours>h` (so that it sorts in order), and part of a host's default metrics.
- Losing a box's Node or Link to a redraw behaves as before: the box stays with its text and saving is refused.

## Testing Decisions

Tests check what a user or a caller can observe, through two existing seams; no screenshot tests.

- The playground's rows tests: flat order with Home, search, the column list, sorting with blanks last.
- The core edit tests (text in, edit, text out): renaming a Link, and the refusals.
- The poller's tests: a boot time becomes the expected uptime.
- A `pnpm drive` run with screenshots. This does not show that scrolling and editing feel right; that is checked by hand.

## Out of Scope

Nesting of any kind, editing anything but ID and Label, reordering or resizing columns, a Type column, history of values, and putting the tab in the `mariner` library.

## Further Notes

A Link renamed here stops receiving readings sent to its old id until the poller's config names the new one.
