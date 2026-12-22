# Arrowhead shapes and colours

## Problem Statement

Every arrowhead is a filled triangle in the line's colour. UML, database and entity relationship diagrams need other ends.

## Solution

Each end of a connection takes its own shape and colour, written in the diagram text or picked in the properties panel.

## Syntax

```
a --> b [start-head: diamond-open, end-head: arrow, end-head-color: red]
CUSTOMER ||--o{ ORDER : places
```

- `start-head`, `end-head`: `none`, `arrow`, `open`, `triangle`, `diamond`, `diamond-open`, `circle`, `circle-open`, `square`, `square-open`, `cross`, `one`, `only-one`, `zero-or-one`, `many`, `one-or-many`, `zero-or-many`. `triangle` is the hollow one (UML inheritance).
- `start-head-color`, `end-head-color`: a colour name or hex. Without one, a head takes the line's colour.
- `start-head-size`, `end-head-size`: units, as `arrowSize`. Each end's own size wins over `arrowSize`, which sets both. So the two ends are independent in shape, colour and size.
- Mermaid's relationship operators: a left marker (`|o`, `||`, `}o`, `}|`), a line (`--` solid, `..` dashed), and a right marker (`o|`, `||`, `o{`, `|{`).

## Implementation Decisions

- `start-head` and `end-head` win over `arrowheads` and over the operator. `arrowheads` still says which ends have a head when no shape is written, and it can remove an operator's marker.
- One function makes every shape's triangles, with the tip on the line's end. The line and traffic stop at the back of the shape, and a marker that the line runs through draws its own stem.
- `arrowSize` scales every shape, and a per-end size replaces it for that end. Relationship markers are longer and wider than a plain arrow of the same size.
- The panel's "Arrow heads" section has a shape, a size and a colour for each end, and a size for both ends, in place of the "Ends" choice.

## Out of Scope

- Mermaid's entity blocks and attribute tables, and its word aliases (`one or more`).
- Drawing heads over objects that hide them (still to be decided).

## Testing Decisions

- Text in, Map out: the attributes and the relationship operators. The existing attribute table covers writing and removing.
- One geometry test: every shape has its tip on the end and lies within its length.
- `pnpm drive smoke`, and screenshots of the shapes.
