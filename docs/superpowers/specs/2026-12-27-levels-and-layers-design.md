# Levels and layers: design

Date: 2026-12-27
Status: Agreed, not implemented

## Problem Statement

A diagram of anything with more than one floor, building, zone or concern gets crowded. A building's network, security and power all join the same equipment, and drawn together they can't be read. Today the only way out is several separate diagrams, which repeat the equipment and can't be flicked between.

## Solution

One diagram can hold several **Levels**, and each Level several **Layers**. One Layer of one Level is shown at a time. A panel in the bottom right shows the Levels as a stack of plates; picking a plate fades to it.

```
level "Building 1" {
  switch sw
  server web
  layer "Network" {
    sw --> web
  }
  layer "Power" {
    web --> sw
  }
}

level "Building 2" {
  server backup
}
```

A **Level** is a self-contained part of a diagram with its own Nodes and Links. A **Layer** is one named set of Links over a Level's Nodes. Both are in the glossary.

This is free and part of mariner.js. It was first built as a private extension, whose behaviour is the starting point.

## User Stories

Writing

1. As an author, I want to group Nodes and Links into named Levels, so that each floor or building is shown on its own.
2. As an author, I want to give a Level named Layers, so that different kinds of Link over the same Nodes don't cross each other.
3. As an author, I want to declare a Node once under its Level, so that every Layer shows the same Node in the same place.
4. As an author, I want Links outside any Layer to show on all of its Level's Layers, so that I don't repeat them.
5. As an author, I want a Level without Layers to work, so that I only add Layers where they help.
6. As an author, I want a Platform and what is in it to work inside a Level as it does outside, so that there is nothing new to learn.
7. As an author, I want an error with a line and column when a block isn't closed, a Layer is outside a Level, or something sits between Levels, so that I can fix it.
8. As an author, I want an error when an id is used in two Levels, or two Levels or two Layers of a Level share a name, so that nothing is ambiguous.
9. As an author, I want an error when a Layer declares a Node, so that I know to move it to the Level.
10. As an author, I want a diagram without Levels to behave exactly as before, so that nothing I have breaks.

Viewing

11. As a viewer, I want a diagram with Levels to open on its first Level and first Layer, so that it always starts the same way.
12. As a viewer, I want a panel showing the Levels as a stack, so that I can see where I am.
13. As a viewer, I want only the current Level opened into its Layers, so that the panel stays readable.
14. As a viewer, I want to pick a plate and see that Level or Layer, so that I can move around.
15. As a viewer, I want the change to fade, without the diagram moving, so that I can follow it.
16. As a viewer, I want a jump across the stack to flick quickly through the plates in between, so that I see the direction without waiting.
17. As a viewer who asks for reduced motion, I want the switch to be immediate.
18. As a viewer, I want to minimise the panel to a button naming the current Level and Layer, so that it is out of the way.
19. As a viewer, I want a tall stack to scroll and follow what I picked, so that ten Levels still fit.
20. As a viewer using a keyboard or a screen reader, I want every plate reachable and named.
21. As a viewer on a dark or a light diagram, I want the panel to stay readable.
22. As a viewer, I want the Camera to stay put and a closed Platform to stay closed when I switch away and back.
23. As a viewer, I want the panel and the properties panel both visible when something is selected.
24. As a reader of a Markdown site using the plugins, I want Levels and Layers to work there too.

Editing and the playground

25. As an editor, I want a change made on screen written into the right Level or Layer of the Source, leaving the rest of the text as it was.
26. As an editor, I want a new Link to go to the Layer on screen and a new Node to its Level.
27. As an editor, I want renaming or deleting a Node to reach every Layer of its Level, so that no Link is left dangling.
28. As an editor, I want selecting something to mark its own lines in the code.
29. As an editor, I want undo, redo and Re-layout to work as they do without Levels.
30. As an editor, I want to stay on the same Level and Layer while I type, so that the view doesn't jump.
31. As an editor, I want a change made while a layout is under way to go to the Layer I made it on, even if I have switched since.
32. As a playground user, I want the Infra tab to list what is on screen.
33. As a playground user, I want share links and Saved diagrams to carry every Level.
34. As a playground user, I want an exported Picture to show the Level and Layer on screen.
35. As a new user, I want an example with Levels among the templates, so that I can find the feature.
36. As someone asking an assistant to write a diagram, I want the syntax it is given to include Levels and Layers.

Live data and the library

37. As an operator, I want Metrics kept for Nodes and Links on Levels that aren't shown, so that switching shows their latest values with their true age.
38. As an operator, I want a Metric for an id that is on no Level still rejected.
39. As a developer, I want to list the Levels, know the current one and switch it from code, so that my page can drive it.
40. As a developer, I want to be told when another Level or Layer is on screen, so that what is beside the diagram can follow.

## Implementation Decisions

### Syntax

- A block opens with `level` or `layer`, a quoted name and `{` at the end of the line, and closes with `}` on a line of its own.
- A `layer` sits directly inside a `level` and lists only Links.
- Only the Header and comments may come before the first Level, and only comments between Levels.
- Node and Link ids are unique across Levels. The numbers given to unnamed ground lines don't count.
- Within a Level, an explicit Link id may repeat across Layers only for the same Link.
- There are no Links between Levels.

### Parser and Map

- `parse` understands Levels itself. A Map stays version 1 and gains an optional list of Levels:

```ts
interface MarinerMap {
  // ...as now
  levels?: { name: string; layers: { name?: string; nodes: MapNode[]; links: MapLink[] }[] }[];
}
```

- Its own `nodes` and `links` are those of the first Layer of the first Level, so anything that knows nothing of Levels still draws something true. A Level without `layer` blocks has one unnamed Layer.
- Each Layer is laid out as a diagram of its own, keeping its Nodes where the Layer before had them. Links outside any Layer may route differently from one Layer to another.
- `previous`, and copying a Map to and from a worker, keep the layout memory of every Layer.
- Renderers are unchanged: each is given one Layer.

### View

- The view draws the panel, so `render`, the Markdown plugins and the playground all have it. There is no setting to turn it on.
- It gains: the list of Levels, the current Level and Layer, the one on screen, `show(level, layer)`, and an event for a change of what is on screen.
- `setMap` stays on the Level and Layer of the same names where the new Map has them.
- Switching lays a picture of the old Layer over the new one and fades it out over 200 ms. Fading by redrawing was tried and was neither smooth nor able to fade Labels.
- The current Level and Layer are never written into the Source, a share link or a Saved diagram.

### Panel

- A stack of flat plates drawn from the Node positions, bottom right. A Level is a thick slab with its name in bold capitals; a Layer a thin sheet in a colour fixed by its name.
- At most 45% of the diagram's height, then it scrolls. A jump takes at most five steps of about 70 ms.
- It takes the look of the properties panel where the page has that theme, and the diagram's colours elsewhere. It stays in the corner; the properties panel ends above it and the metrics list sits to its left.

### Editing

- An edit reported by the view says which Level and Layer it was made on, and `editSource` writes it there. A queued edit therefore can't land on the wrong Layer.
- `sourceSpans` is told the Layer too, as a Link id can mean different lines on different Layers.
- A new Node or Link is numbered so as not to clash with an id on any Level.

### Live data

- `View.update` and removing a Metric accept any id on any Level, and keep its value until it is shown.

## Testing Decisions

A good test goes through the public API and checks what a user would get: what a Source parses to, what the text becomes after an edit, and what a view draws.

- Map JSON snapshot of an example with Levels, as for the other examples.
- Text-edit tests (text in, edit, text out) for each kind of edit on a Level and a Layer, extending the existing edit tests.
- A few targeted tests for the errors.
- View tests for switching and for Metrics on a Level that isn't shown, extending the existing view tests.
- `pnpm drive smoke` draws and switches a Levels example and fails on console errors.

No screenshot or browser tests are added to the test suite. None of this proves that it looks right: the fade and the panel are judged by eye in the playground.

## Out of Scope

- Buttons to add, rename or remove Levels and Layers.
- Links between Levels.
- Showing several Layers or Levels at once.
- Movement while switching (tried and rejected).
- Remembering or choosing which Level a diagram opens on, and authors choosing Layer colours.
- Releasing to npm.

## Further Notes

- Closes #169 (reserve `level` and `layer`) and #170 (hold Metrics for ids that aren't on screen).
- The private extension is retired once this is released.
- A user would notice this, so it needs a `CHANGELOG.md` line under `New features`.
