# Flat shapes — design

## Problem Statement

A Mermaid flowchart is drawn in shapes that say what each step is: a decision, a document, a store. Mariner has none of them. Its plain shapes are solids, so a diamond is an octahedron and a circle a ball, and an imported flowchart doesn't read like one.

## Solution

The Library's Shapes have a flat version of every shape on Mermaid's flowchart page: its outline lying on the ground and extruded a little way up, with the words written on top. Mermaid import uses them.

## User Stories

1. As an author, I want every Mermaid flowchart shape in the Library, so that I can draw a flowchart by hand.
2. As an author, I want them in every Renderer, so that changing the look keeps the meaning.
3. As an author, I want the Label written on the shape, wrapped and centred, so that it reads as in Mermaid.
4. As an author, I want the Label's Style to be on shape, standard or callout, for one shape or for all, so that I can have a floating Label instead.
5. As an author, I want to drag a side to make room for more words, without stretching its corners and lines.
6. As someone importing Mermaid, I want each shape to become its flat one, large enough for its words.
7. As the owner of an old diagram, I want `diamond`, `sphere` and the rest drawn as before.

## Implementation Decisions

- 52 Entity types in the starter Pack: `flat-` and Mermaid's name for the shape. Its `text` block is Mariner's `text`. Each has Mermaid's name for its use ("Decision") as its product name, for the Library's search.
- `EntityType.flat` gives the parts for a size: outlines, each with a Colour role and the heights it runs between, and the box for the words. The shape is made anew at each size, so lines and corners keep theirs. All are 2 Units high at any size.
- Two Colour roles: body, and accent for the raised lines (a double circle's ring, a frame's bars). Stacked shapes are real layers.
- `renderer-three-base` turns the parts into geometry, for every Renderer to paint. iso-pixel draws this too rather than voxels: at a Unit to a voxel most outlines couldn't be told apart.
- The words are flat text, as `text` has: Markdown, wrapped, cut with an ellipsis, in a colour that can be read on what is under them. They turn with the shape. A comment's words lie on the ground beside its brace.
- Shapes too small for words (fork, junction, start, stop, summary, collate, lightning bolt) have none on them, so they keep the floating Label.
- `text-style: on-shape` puts the Label on the shape, by the shape or by the Header. It is the default, and `standard` on anything but a flat shape. Only one Label is shown, but live values always float. `top-label` is for Platforms alone.
- Person is a head and a body. Bucket, browser, console and cloud are outlines of the thing.
- Import: a label that names a thing still picks it, in a plain or rounded box or a cylinder. Every other shape is its flat one. A shape whose words don't fit is written with a `size`.

## Testing Decisions

- Import: every name in Mermaid's table in, the type expected out, and the result parses.
- The existing model tests, extended: each flat shape stays in its box in the smooth, styled and pixel Renderers, at its own size and another.
- Edit: a side of a flat shape is resized, and its height stays.
- By eye: `pnpm drive sheet` of all 52 in every Renderer, and `pnpm drive smoke`.
- Not proven: that words can be read at every zoom and angle, or that a shape looks right to anyone else.

## Out of Scope

- Other kinds of Mermaid diagram, exporting to Mermaid, and Mermaid's colours.
- Links meeting a slanted side exactly: they stop at the edge of the shape's box, as for the solids.
