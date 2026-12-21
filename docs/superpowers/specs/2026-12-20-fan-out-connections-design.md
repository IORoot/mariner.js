# Fan-out connections

> **Superseded.** Fan-out branching was reverted. See [docs/superpowers/specs/2026-12-21-standalone-connections-design.md](2026-12-21-standalone-connections-design.md).

## Problem Statement

In large diagrams, the connections are the hard part to read. Today every connection joins exactly one source to exactly one destination, so a router feeding three machines needs three separate lines that each start from the router. The diagram fills up with parallel lines, and the user cannot see that they all come from one trunk.

The user also needs each connection to be its own thing. A router-to-machine link has its own bandwidth and traffic, which can differ from the link to the next machine, so live data must attach to each segment individually, not just to a whole connection between two entities.

## Solution

A connection can branch. A line can have other lines coming off it at chosen points, so one trunk splits into several legs, and several lines can converge on one point as a merge.

Every segment is a connection with its own ID. Segment IDs are hierarchical: the first connection is `1`, its branches are `1.1` and `1.2`, and a branch of `1.1` is `1.1.1`. Each segment carries its own live data, style and label, and can be referred to in text and in the editor.

A branch starts at a position on its parent, measured in units along the parent's routed path from the parent's start. The default is the parent's end. Writing `1@3` means three grid steps along line `1`. A merge is a connection whose end is a unit position on another connection.

In the editor, a Branch mode lets the user hover a line to see its unit scale, click to place a branch or merge point, and draw the new connection. The editor writes the text, which stays the source of truth.

## User Stories

1. As a diagram author, I want one connection to split into several lines, so that a router feeding three machines draws one trunk with three legs.
2. As a diagram author, I want a leg to start at a chosen point along another line, so that I control where the legs leave the trunk.
3. As a diagram author, I want the default branch point to be the end of the parent line, so that a simple fan-out needs no position.
4. As a diagram author, I want to give a branch point as a number of units from the parent's start, so that I can place it precisely on a long line.
5. As a diagram author, I want unit positions to count every grid step along the routed path, including vertical steps, so that the position matches the route I can see.
6. As a diagram author, I want several lines to converge on the same node, so that I can draw a merge where traffic from many sources joins.
7. As a diagram author, I want a line to end at a unit position on another line, so that I can merge into the middle of a trunk.
8. As a diagram author, I want every segment to have its own ID, so that each one can be referenced from text and from live data.
9. As a diagram author, I want the first connection to be `1` and its branches to be `1.1`, `1.2`, and so on, so that I can tell from an ID where a segment came from.
10. As a diagram author, I want branches of branches to nest their IDs, so that `1.1.1` is a branch of `1.1`.
11. As a diagram author, I want IDs to stay the same when I edit the diagram, so that live data attached to `1.2` stays on `1.2`.
12. As a diagram author, I want to give a connection an explicit ID, so that I can use a name that means something to me.
13. As a monitoring user, I want each segment to carry its own bandwidth and traffic, so that I can see that one machine's link is busier than its siblings.
14. As a monitoring user, I want live data on a leg not to be derived from its parent, so that each leg's numbers are its own measurement.
15. As a monitoring user, I want a parent's live data to stay on the parent, so that I can compare a trunk with its legs.
16. As a diagram author, I want a new leg to copy its parent's style at creation, so that a dashed trunk gives dashed legs without extra work.
17. As a diagram author, I want to restyle one leg without changing its siblings or its parent, so that I can highlight a single link.
18. As a diagram author, I want a leg to be able to carry its own label, so that each leg's destination or purpose is readable.
19. As a diagram author, I want a position past the end of the parent to be flagged as an error, so that I know the branch point is not on the line.
20. As a diagram author, I want a branch to only refer to lines declared earlier in the text, so that a diagram always builds in order and can never loop back on itself.
21. As a diagram author, I want deleting a line to keep its branches as loose ends at their starting points, so that deleting a trunk does not silently remove the legs.
22. As a diagram author, I want to move a line and have its legs and merge points follow it, so that the fan-out stays attached as I rearrange the diagram.
23. As a diagram author, I want the legs to leave the parent's path directly, so that the drawing stays clean with no junction marker.
24. As a diagram author, I want a Branch mode in the editor, so that picking a branch point never interferes with moving or altering a line.
25. As a diagram author, I want to hover a line in Branch mode and see its unit scale, so that I can judge where to click.
26. As a diagram author, I want a click in Branch mode to snap to a whole unit, so that every branch point is a position I can write as text.
27. As a diagram author, I want to leave Branch mode with Escape, so that I return to normal editing.
28. As a diagram author, I want the editor to write the `line@units` text for me, so that the text and the diagram always agree.
29. As a diagram author, I want to draw a merge in Branch mode by clicking a point on an existing line, so that merges use the same flow as branches.
30. As a diagram author, I want all my existing diagrams to keep working, so that adding branches does not change what I already have.
31. As a diagram author, I want fan-out to draw in every renderer, so that I can switch between looks without losing the branches.

## Implementation Decisions

- **Segment model.** A connection is a segment with its own ID, whether it is a root, a branch or a merge. A branch is a connection whose start is a unit position on another connection. A merge is a connection whose end is a unit position on another connection. Connections that start or end on a node keep their current shape.
- **Positions.** A position is a whole number of grid steps along the parent's routed path from its start, counting every step including vertical ones. It is written `line@units`. A position past the end of the parent is an error, reported in the text and flagged in the editor. It is not clamped.
- **Position syntax.** The `@` separator is used so the `:` stays reserved for labels. The same form is used for a branch start and a merge end.
- **Default start.** A branch with no position starts at the end of its parent.
- **Declaration order.** A branch or merge may only refer to a connection declared earlier in the text. This makes cycles impossible and makes the text order the build order.
- **IDs.** IDs are hierarchical. A root is numbered from `1`, and a branch takes its parent's ID plus the next index, so `1.1`, `1.2`, and `1.1.1`. IDs are assigned once when a segment is created and are never renumbered on edits. An explicit `id:` overrides the generated ID. Roots are numbered in declaration order, so existing connections get numeric IDs in place of their former default `from>to` IDs; any live data keyed by the old IDs must be re-keyed. A connection typed by hand with no `id:` gets its ID written into the text (`[id: N]`) the first time the editor sees it, so later inserts cannot renumber it.
- **Live data.** Each connection has its own live data keyed by its ID. Nothing is inherited from the parent. The live store does not change shape.
- **Style and label.** A new leg copies its parent's style (solid, dashed, thick, arrows, colour, look) at creation and is then independent. Each segment has its own label.
- **Moving a parent.** A branch or merge point is defined along its parent's route, so moving or re-routing a parent moves its legs' start points and its merge points with it. A move that leaves a position past the parent's new end is flagged as an error.
- **Deletion.** Deleting a connection keeps its branches and merges as loose ends at the point where they attached to the deleted line. Other connections are never removed by deleting a line.
- **Routing.** Positions are resolved on the routed path, which already exists as a sequence of unit steps. A leg is routed from its start point on the parent's path to its end.
- **Rendering.** Legs leave the parent's path directly. No junction marker is drawn. The shared cable and routing helpers draw the legs, so each renderer gets fan-out without its own branch logic. Every renderer is checked with the headless smoke run.
- **Editor.** A Branch mode is entered from the toolbar and left with Escape. While it is active, hovering a line shows its unit scale. The flow is two clicks: the first click starts a connection at the unit under the pointer, snapped to a whole unit on a line, or at a node; the second click ends it at a node or a unit on another line. The text is written when the second click lands. Branches and merges use this same flow. Moving and editing lines outside Branch mode are unaffected. The editor writes the text, and the text stays the single source of truth.
- **Editing branch legs.** Once a branch exists, its legs behave like any other connection: ends can be dragged, and corners added and moved with the same handles. A dragged start re-picks its point the same way Branch mode does: a node side, or a whole unit on a line declared earlier in the text. The leg keeps its own ID.
- **Branch button.** The Branch control is shown only while a connection is selected, directly under the floating properties panel. Clearing the selection turns Branch mode off.
- **Text edits.** Creating, restyling and removing a branch are all text edits, so the existing text-in, edit, text-out pattern covers them.

## Testing Decisions

- **What makes a good test.** A test states a diagram in text, or applies one edit to it, and checks the observable result: the Map, the text after an edit, or a parse error. It does not check internal data structures or how routing is computed.
- **Modules tested.**
  - The core parser and layout, through text in and Map JSON out: a branch produces the right segment IDs, start points and positions; a merge produces two connections ending on the same point; a position past the end is an error; a forward reference is an error.
  - The core edit module, through text in, edit, text out: creating a branch from a point on a line writes `1@3`, renaming or moving a parent keeps children's IDs, deleting a parent leaves its children as loose ends, and restyling one leg leaves the others unchanged.
  - The renderers, through the existing headless smoke run for every renderer, which fails on console errors.
- **Prior art.** The existing example diagrams are checked as Map JSON snapshots. The text-edit tests cover link creation, restyling, removal and loose ends. The parse tests check parsed link paths. New tests extend or replace these where they overlap, rather than adding alongside them.
- **Test count.** Keep this to a few tests. Extend the example set with one fan-out diagram and one merge diagram, then add edit tests only for the behaviour that is new.

## Out of Scope

- Dragging a branch point along its parent after it is placed. Its start is re-picked by dragging its end, not by sliding along the parent.
- Junction markers or hub shapes where legs meet.
- Inheriting live data or style from a parent after a leg is created.
- Renumbering IDs when the diagram changes.
- Cycles and forward references between connections.
- Positions measured by anything other than grid steps along the routed path.

## Further Notes

- The `line@units` form and the hierarchical IDs are the two syntax decisions most likely to need revisiting once the feature is used in practice. Both should be recorded as decisions if they change.
- The glossary and ADRs for this area were not changed by this spec. If the terms "branch", "merge" and "segment" need recording in `GLOSSARY.md`, that should happen with the implementation.
