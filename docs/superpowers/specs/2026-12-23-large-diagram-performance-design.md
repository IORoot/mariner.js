# Large diagrams: fast layout, and a page that never freezes

Status: ready-for-agent

## Problem Statement

Pasting an 850-line infrastructure diagram into the playground freezes the page until the browser says it is unresponsive. The diagram is ordinary output of mariner-importer: 390 Nodes and 319 Links. Its layout takes about 110 seconds, on the page's own thread.

It is worse than one long wait. The playground lays the whole diagram out again after every pause in typing and every edit made in the view, even one that can't move anything, such as changing a Label. A diagram this size can't be edited at all.

## Solution

Large diagrams draw in seconds and can be edited. The page stays usable while a layout is worked out. An edit that moves nothing shows almost at once. Small diagrams look exactly as they do today; in large ones some Links take a slightly different Route.

Targets, on the author's Apple M4:

| Case | Target |
| --- | --- |
| 850-line diagram, pasted to drawn | under 3 s |
| 3,400-line diagram, pasted to drawn | under 10 s |
| Label or colour edit in the 850-line diagram | under 0.5 s |

There is no promise for a diagram of any size: there will always be one too large.

## User Stories

### Opening large diagrams

1. As a diagram author, I want an 850-line Source to draw in under 3 seconds, so that I can use Mariner for real infrastructure.
2. As a diagram author, I want a 3,400-line Source to draw in under 10 seconds, so that I can put a whole estate in one diagram.
3. As a diagram author, I want to paste a large Source without the browser calling the page unresponsive, so that I don't lose my work.
4. As a diagram author, I want to be told that a layout is being worked out, so that I know the page hasn't failed.
5. As a diagram author, I want the last diagram to stay on screen until the new one is ready, so that the view doesn't go blank.
6. As a diagram author, I want reloading the page with a large diagram open to lay it out once and not twice, so that I wait half as long.

### Editing large diagrams

7. As a diagram author, I want to keep typing while a layout is worked out, so that I'm not held up.
8. As a diagram author, I want newer text to replace a layout still under way, so that I don't wait for one I no longer want.
9. As a diagram author, I want a changed Label to show in under half a second, so that naming things feels immediate.
10. As a diagram author, I want the same for colours, Icons, opacity, Heads, line styles and Traffic, so that styling feels immediate.
11. As a diagram author, I want an edit that moves nothing to leave every Node and Route where it was, so that the diagram doesn't shift under me.
12. As a diagram author, I want moving, resizing, turning, adding and deleting Nodes to go on working as now, so that speed costs me no features.
13. As a diagram author, I want "re-layout" to go on making a fresh layout, so that I can still tidy a diagram.
14. As a diagram author, I want parse errors to go on showing against the right text, so that I can fix them.

### Looking at large diagrams

15. As a viewer, I want collapsing and opening a Platform not to work out again what is already known, so that exploring is quick.
16. As a viewer, I want switching Renderer not to route again when the sizes of things are the same, so that comparing looks is quick.
17. As a viewer, I want live values arriving not to route anything again, so that a monitored diagram stays smooth.
18. As a diagram author, I want a Saved diagram's picture to be made from the layout already on screen, so that saving doesn't cost another one.

### How Routes look

19. As a diagram author, I want small diagrams to have exactly the Routes they have now, so that nothing I have published changes.
20. As a diagram author, I want Links in a large diagram still to keep clear of Objects, so that it stays readable.
21. As a diagram author, I want Links still to separate from one another, so that I can follow each one.
22. As a diagram author, I want the same Source to give the same Routes on any computer, so that a shared diagram looks the same to everyone.
23. As a diagram author, I want Routes I shaped by hand left as I shaped them, so that my work is kept.

### Using the library

24. As a site owner, I want `mariner-js` to give me the faster layout with no change to my code, so that I only have to update it.
25. As a site owner, I want to draw a Map I have already parsed, so that I don't pay for a second layout.
26. As a site owner, I want the library to need no worker or extra file, so that my build still works.
27. As the maintainer, I want a test that fails if routing becomes expensive again, so that this doesn't come back unnoticed.

## Implementation Decisions

### What was measured

Measured on 2026-12-23 with the 849-line diagram and `mariner-js` 0.3.2, whose routing and layout code is the same as 0.3.3's.

- Routing is about 98% of layout. Placing the Nodes with elk takes about 0.7 s.
- The ground is 2,932 by 1,567 Units: 4.6 million cells. For every Link the router makes and clears over 220 MB of arrays, then searches with a queue of small objects.
- Drawing is not the problem at this size: about 0.6 s to build, then 60 frames a second, zoomed out included.

Prototypes, each compared with the original's Routes:

| Router | Layout | Routes changed | Corners |
| --- | --- | --- | --- |
| Original | 102–121 s | | 3,101 |
| Same search, cheaper to run | 18–19 s | 0 of 319 | 3,101 |
| Near-best, weight 1.5 | 4.8 s | 243 | 3,954 |
| Near-best, weight 3 | 1.8 s | 253 | 4,516 |

What was built, on the same diagram and the same M4, version 0.4.0 included:

| | 849 lines | 3,401 lines |
| --- | --- | --- |
| Layout, in Node | 2.1 s | 8.0 s |
| Pasted to drawn, in the playground | 2.4 s | 7.6 s |
| Label edit to drawn, in the playground | 0.24 s | not timed |
| States searched | 11.9 million | 43.6 million |

In the 849-line diagram 163 of 319 Routes changed, with 3,145 corners where the original has 3,101, and the same total length to within 0.01%.

In the prototype at weight 3 the Routes' total length grew by 0.6%. Four copies of the diagram, 3,401 lines, laid out in 6.4 s in Node using about 1 GB of memory.

### 1. The same search, cheaper to run

- What a search needs is made once for a layout and reused by each Link. Only what the last Link touched is cleared.
- The queue is flat number arrays, with the same order among equals as before. That order is what keeps Routes identical, so it holds for the exact search. The searches of step 2 use a faster queue with an order of its own.
- Each cell records which set of Platforms covers it, found once. A Link then decides which sets are solid to it, or cost extra, not which cells.
- This step changes no Route in any diagram.

### 2. A near-best search for expensive Links

- Each Link is searched exactly, up to 40,000 states. Past that, it is searched again with its distance estimate multiplied by a weight, which finds a good Route much sooner.
- There are two weights: 1.1 up to 100,000 states, then 3 up to 1,000,000. The low one keeps Routes close to the best where it is enough; the high one is for the Links it isn't enough for.
- A near-best Route takes needless steps to the side. So it is straightened: the Link is searched once more for its best Route, turning only on the lines where the near-best one turns, and not laid along another Link that it was clear of. That search has a limit of 100,000 states, past which the near-best Route is kept as it is.
- The limits count states and never time, so that every computer gives the same Routes.
- They are for each Link by itself, so that one more Link elsewhere doesn't switch the whole diagram over.
- Limits and weights are fixed constants, not a Setting, chosen by measuring. Every example diagram in the repository stays under the first limit, so its Routes are as they were. The last is over three times what any Link of the 3,401-line diagram needed.
- A Link that reaches the last limit is taken to be walled in, and takes the single bend that walled-in Links have always taken.

### 3. No layout for an edit that moves nothing

- A layout remembers what decided it: each Node's id, type, parent, size, turn and placement, and each Link's ends, sides and hand-made corners. When a parse is given a previous Map and these are the same, it keeps that Map's positions and Routes and changes only the rest.
- A parse with no previous Map is always a fresh layout.
- Routes are likewise remembered by what decides them, for the few most recent. This serves Renderers with their own footprints, Collapsed Platforms and live values, which each route again today.
- A Label edit still draws the whole diagram again, which took 0.7 s for 390 Nodes in the style Renderers, nearly all of it making the same few shapes for each Object. Objects that look the same now share their shapes and materials within one drawing. Each still moves by itself.
- Routing only the Links near a moved Node is left out unless the targets are missed without it. Links avoid one another, so a partial result can differ from a full one.

### 4. One layout where there are now two

- `render` accepts a Map as well as Source. The playground gives it the Map it has just parsed.
- `run` parses each diagram once too, and gives `render` the Map.
- A Saved diagram's picture uses the Map on screen when it is of the same Source.

### 5. Layout off the page's thread

- The playground parses in a background worker. The library's `parse` stays as it is, so sites need no worker.
- What a layout remembers is kept beside the Map and is lost when a Map is copied between threads. It has to travel with the Map in both directions, or nudged Nodes will jump on the next edit.
- A running layout can't be interrupted, so newer text ends the worker and starts another. The existing rule that only the latest text is drawn stays.
- An edit made in the view during a layout is made to the thing the author meant, or left out with a message. Where that can't be known for sure, it is left out.
  - Edits wait for the layout and are then made in order, a layout for each. Moves of the same Nodes, one after the other, are made as one if nothing is in the way of any of them, as they then end where they would one at a time.
  - If only the same text is being laid out again, as when another Renderer is picked, the edit is made at once. A Re-layout is let finish first, as an edit that moves something writes down every Node's place and would leave it nothing to do.
  - What waits is matched to the edit it follows, never by comparing texts: the same text can come back by undo.
  - If the text changes in any way but by an edit in the view, all that waits is left out.
  - Also left out: anything done to what has gone; what is put on a Platform (added, moved, copied, or the end of a new Link) that an edit still being laid out moves, resizes, turns or deletes; shaping a Route by hand; an edit to an Icon of a Node that is losing another; a new Link or a resize behind a turn; an edit to a Link once a Node has gone to another Platform or a Link has been copied; and after a Re-layout that moved anything, what was put at a spot, drags included.
- A Re-layout stays a fresh layout until it is drawn, whatever is typed or picked meanwhile, mistakes in the text included. One that fails in any other way, such as by a worker crash, is forgotten: it would most likely fail again at every edit. The author can ask for it again.
- Pictures of other diagrams have a time limit, so that one can't hold up the rest. The open diagram has none.
- A note that layout is under way shows only after a short delay, so that small diagrams don't flicker.
- A write by an AI through MCP is checked for mistakes before it is made, but not laid out: the playground lays out the text it then has, as for any other change.
- Errors come back as the same `ParseError`, with its position.
- If a worker can't be started, the playground parses on the page as it does now.
- Collapsing a Platform, and a Renderer with its own footprints, still route on the page's thread. Steps 1 to 3 make that short, not nothing.

### Order

Steps 1 to 4 are independent of the worker and come first; each is useful alone. Then 5. Release `mariner-js` after step 4 or later.

## Testing Decisions

- A good test here looks at the Map that `parse` returns, not at the router's insides.
- For layout and Routes, one seam: the public `parse`. This was agreed with the user.
- What the playground does around a layout has two more, both without a browser: `createBackgroundParse` and `createParseInTurn`, given a stand-in for the worker, and `createFollowText`, given an editor and view with nothing to see and layouts that finish when told. Both use the real `parse` and `editSource`.
- `render` given a Map, and the shapes Objects share, are tested through `render` and the style Renderers' drawing.
- **Routes unchanged.** The one existing Map JSON snapshot is of a small diagram, too little to show this. Before the router is touched, add one of a mid-sized example with nested Platforms, Links that share a way and Links to Platforms. Neither may be updated by this work.
- **Work limited.** A large diagram, generated in the test, must stay under a set number of states searched. The count is reported beside the Map with the existing parse timings. A count is steady from run to run, where a time is not.
- **Nothing moves.** Extend an existing test: after a Label edit, positions and Routes equal those before, and no states were searched.
- The suite must stay under 10 seconds. The user's own diagram is not added to the repository.
- By hand: time the three targets in the playground, type during a layout, and run `pnpm drive smoke`.
- What this can't prove: that near-best Routes look right. The user judges that by eye on the real diagram.

## Out of Scope

- A sparse grid in place of one cell per Unit. Memory grows with the ground's area, so diagrams well past 3,400 lines will need it.
- Changing how Nodes are placed, or replacing elk.
- Fewer draw calls, and cheaper Label placing. At 3,401 lines a zoom step took about 24 ms, which is worth a separate look.
- Partial routing, as above.
- Mariner Viewer. It needs the new release, its own double layout removed, and a better opening view for large diagrams.

## Further Notes

- The playground was timed in headless Chromium, on a first paste: a text laid out before is quicker.
- At 3,401 lines layout takes about 1.3 GB of memory in Node. If more speed is needed, elk and drawing are the next places to look.
