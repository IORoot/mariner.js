# World-anchored layout and platforms

Replaces the "Container size" section of `2026-12-18-view-and-shape-controls-design.md`
and drag-following of `right-of`/`below` in the original design.

## Position

- The world is the anchor. Dragging something moves it and its contents, nothing else.
- `right-of`, `below`, `gap`, `nudge` stay as a way to write a starting layout by hand.
- The first edit that changes geometry (move, resize, turn, add, delete) writes
  `at:` on every node and `size:` on every platform, so nothing can shift later.
- `at` inside a platform counts from its corner and may be negative (a straddling object).

## Platform size

- `[size: WxD]` on a platform, before its own turn. Without it a platform fits its contents.
- Every side drags. An edge stops 1 unit short of what it meets; over an object it
  already crosses, it stops with 1 unit of that object still on the platform.
- `grow` is removed.

## Membership

- Membership always matches what is on screen, recalculated after every geometric edit.
- An object belongs to every platform it stands on by at least 1 unit. It is written
  inside its home (the one holding most of it) with the others in `[also-in: a b]`.
  A platform that only contains another platform the object is on is not listed.
- A platform is inside another only when wholly within it.
- Platforms may partly overlap; the shared area shows a blend of both colours.
- Dragging a platform carries what is written inside it. Shared objects whose home
  is elsewhere stay put.
- Objects may straddle platform edges but not sit on each other: a drop onto an
  object slides to the nearest clear spot.
- Deleting a platform keeps shared objects, moving them to their other platform.
- Selecting a platform includes its shared objects, in the diagram and the code.

## One platform style

- Flat slab, square grid, one thin solid border, in every renderer. No dashes,
  pillars, barriers or walls (`[walls]` is removed).
- One colour per platform (`color:`); field, grid and border are shades of it.
  Each platform type has its own default colour.

## Library

- A grid of small renderings of each entity in the current theme, names underneath.

## Highlighting

- The code highlight clears while the text is ahead of the diagram (e.g. an error),
  rather than staying on whatever was last selected.
