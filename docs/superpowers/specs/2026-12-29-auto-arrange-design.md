# Auto arrange

Status: agreed with the user 2026-12-29. Terms are those of `GLOSSARY.md`.

## Problem

One drag writes `at` on every Node, and Re-layout never moves a Node with `at`. So once a diagram has been touched by hand there is no way to have it laid out again, and there has only ever been one way of laying it out.

## What it does

An **Auto arrange** button at the top of the Infra tab, beside Columns, opens a menu of four pictured tiles. A click applies one at once and leaves the menu open, so another can be tried. The menu says what it will act on: "Whole diagram" or "3 selected".

| Method | Places Nodes |
|---|---|
| Horizontal | along the Links, down one diagonal of the ground |
| Vertical | along the Links, down the other |
| Tree | parents above children, by Link direction |
| Grid | in rows and columns in Source order, ignoring Links |

An arrangement is one Edit, so one Undo. What each Node stands on, and what it is linked to, never change.

## Rules

- **Nothing selected** (or only Links): everything on the Level on screen, Platform by Platform from the inside out. Each Platform is resized to fit its contents.
- **One Platform selected**: its contents, all the way down.
- **Several Nodes selected**: those standing on the same Platform are arranged among themselves, about the spot they were in, clear of what isn't selected. A selected Platform carries its contents along unchanged. Something selected inside something selected goes with it.
- **With a selection**, the Platform arranged on grows if it must and never shrinks. A neighbour it would then reach moves just far enough to clear it, and so on outwards. Nothing else unselected moves.
- **Shared Objects**: nesting follows from what overlaps, so Platforms sharing an Object keep their places relative to each other and move as one block with their insides unchanged. With a selection they move only if all of the block is selected.
- **Links** touching a Node that moved lose their hand-made corners, sides and offsets, on every Layer of the Level. All else about them stays. The Links of the Layer on screen decide the arrangement.
- **Loose ends** move with the Node at the other end. A Link with two stays where it is.
- **Spacing**: a slider under the tiles, 2 to 100 Units and 4 to begin with, is the least gap between the things arranged. Horizontal and Vertical leave double along the Links. Moving it changes nothing until a tile is clicked. It is kept in the browser, not in the Source. The margin inside a Platform's edge (4) and the gap to what isn't selected (2) don't follow it.
- **Change spacing only**, a button under the slider (method `keep`), leaves the layout as it is but for its gaps. The usual gap between neighbours becomes the spacing, wider ones stay as much wider, and none is less. Order along both axes stays, as does what shares a middle. Platforms are fitted as for any method. Links keep the sides they were told to use, but hand-made corners go, as they were made for the old places.
- An arrangement that would put anything past the 2000 Units a position can be is not made, and the menu says to use a smaller spacing.
- **The Camera** is fitted to the diagram after all of it is arranged, and left alone after a selection is.
- If there is nothing to arrange (one Object, or Nodes each on a different Platform), it says so.

## How

- `arrangement(map, { method, ids, where })` in `core` resolves to an `arrange` Edit holding the new places, or `undefined` if there is nothing to arrange. `editSource` makes it. Two steps because elk is asynchronous and `editSource` is not.
- Each Platform's contents are one flat elk graph (`layered` or `mrtree`), a Link counting between the two siblings that hold its ends. Grid is ours: elk's packing doesn't line up in columns.
- An `arrange` Edit made on one Map can't be made on another, so it is never carried across a layout. The playground draws pending text first.
- MCP: an `arrange` tool for the tab, with a method and optional ids and spacing (4 if left out, whatever the slider says).

## Verification

- Through `parse`, `arrangement` and `editSource`: Source in, Source out. The same nesting and Links, no gap under the spacing asked for, unselected Nodes still, for each method over the example diagrams.
- `pnpm drive`: click each tile, Undo, screenshots.
- Neither shows that a layout looks good. That is judged by eye.

## Out of scope

A random method, spacing by direction or by Platform, animated movement, arranging on a timer, and a button in the `mariner-js` viewer.
