# Callout labels

Status: agreed in conversation on 2026-12-28. Built in this pull request.

## Problem Statement

Every Label sits flat over its Object's top, as a plain box of text. It reads as a row of text pasted over the diagram. Authors want a cleaner look for those who like one: the box is rounded, and a fine dotted line runs from the Object up to it.

## Solution

A new Look attribute, `text-style`, with two values:

- `standard`: the default, and what every diagram gets today, unchanged.
- `callout`: the Label's box is rounded and edged, and sits a little above its Object with a dotted line joining the two.

```mariner
server web1 [text-style: callout]
```

It is a Look like `text-color` or `text-position`, so it can be written in the Header (for every Label), on a Node or a Link, and set from the Settings panel's Labels section, which writes the Header. The Properties panel offers it per Node and Link as it does the other looks.

A second Look, `text-line-length`, sets how long a callout's line is, and so how far above its Object the Label sits: a whole number of CSS px from 0 to 400, 24 if not given. It can be written wherever `text-style` can, and means nothing on a standard Label. The Settings and Properties panels show its "Line length" field only while the style in force is callout.

In the Properties panel the Style select shows the style in force, so that one Label can be set to `standard` under a `callout` Header.

## Glossary

Uses the existing **Look**, **Label**, **Setting** and **Attribute** terms. A callout is a **Label** style, not a **Renderer**: it is one more look, so it works in every Renderer that draws Labels. Flat text (`text`) has no Label to style and is unaffected.

## User Stories

1. As an author, I want to choose a callout look for every label in the diagram, so that I can change the whole diagram in one setting.
2. As an author, I want one label to be a callout while the rest stay standard, so that I can call out one thing.
3. As an author, I want the standard look to stay exactly as it is, so that existing diagrams don't change.

## Decisions

- **Name and values.** `text-style: standard` or `text-style: callout`. Anything else is a Source problem, reported like other bad look values. Absent means standard.
- **Where a callout sits.** A single-anchor Label (an Object or a Link's label) with automatic placement moves up by `CALLOUT_RISE` = 24 CSS px, so the dotted line has room to show. Its box is centred over the anchor, as standard labels are. With no line length set, a crowded callout moves higher, on a longer line, rather than hiding: it takes the lowest of 8 heights, a box apart, that is clear of the other labels, so live values are not lost. It goes back down as soon as there is room. A length that is set, by the Label or the Header, is used exactly: that callout stays there and is shown whatever it overlaps, as a Label placed by `text-position` or `text-offset` is. A renderer that sets its object labels below the footprint (`below`) still puts a callout above, as its line needs the top.
- **The line.** A line of round 3 px dots, one every 6 px, in the label's text colour, from the anchor up to the box's bottom edge centre. If the box ends up below the anchor (for example, an offset that moves it down), the line runs from the anchor to the box's top edge centre. Every line is drawn beneath every Label, so a line never crosses in front of one. Each still hides and fades with its own box.
- **The box.** Same padding, font and colours as standard, plus `border-radius: 6px` and a 1 px solid border mixed from 40% of the text colour and 60% of the theme's label background. The background fills the rounded box only, and changing it leaves the corners and border as they are. Platforms and labels placed by `text-position` get the rounded, edged box but no line, as there is no single point to hang it from. (Their anchors are many.)
- **Settings panel.** A "Style" row with `standard` and `callout` choices, beside Font. Choosing standard removes the header setting, like the other rows.
- **Picture export.** Picture export paints the box's fill but not its border or the dotted line, so a PNG or PDF of a callout has no line. Accepted for now; see the `shortcut:` comment in the code.

## Implementation Outline

1. `packages/core/src/look.ts`: add `style?: LabelStyleKind` (`"standard" | "callout"`) to `LabelLook`, `lineLength?: number`, their attributes in `LOOK_ATTRIBUTES`, rules in `RULES`, and the value list export. `schema.ts` lists both.
2. `packages/core/src/attributes.ts`: an example in `LOOK_EXAMPLES` (this makes the attribute's own tests).
3. `packages/renderer-three-base/src/labels.ts`: in `create`, the callout border and radius; in `place`, the rise for a single-anchor automatic placement; in `draw`, move and size the dotted line, which lives in a layer under all the labels. A pure helper `leaderOf(anchor, box)` returns the line's place and height, and carries a unit test (the one piece of tricky logic).
4. `packages/playground/src/label-settings.ts`: the Style and Line length rows.
5. `packages/mariner/src/properties-panel.ts`: a Style select and Line length field in `lookRows`.
6. `packages/playground/src/mcp/reference.ts` and `README.md`: document `text-style` and `text-line-length` beside the other label looks.
7. `CHANGELOG.md`: one line under Unreleased, New features.

## Out of Scope

- Other callout shapes (a pointer tail, a different line style), and a per-diagram choice of line colour.
- Picture export of the border and the dotted line (noted above).
- Flat text callouts.
