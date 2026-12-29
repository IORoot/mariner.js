# Platform label spacing and default corner radius

Two small look changes to Platforms. Neither changes the Map format or any setting's syntax.

## 1. Platform name spacing

A Platform's name is flat text on its top face, along the front edge (see `words.ts`). Its gaps looked uneven: the gap to the front edge was larger than the gap to the sides. Cause: the line box is 1.125 letter heights and the baseline sits at 0.85, so the letters have 0.275 of a letter height of empty space under them and less above.

Change:
- The block moves toward the front edge by that difference, so the letters are the same distance from the front edge as from the sides.
- The margin from the Platform's edge goes from 1 Unit to 1.5 Units, so the sides have more room, including the left side for left-aligned names.

Not changed: the wrapping and ellipsis rules, the `deboss-*` settings, and the other renderers' use of the same text.

## 2. Default corner radius

A Platform with no `platform-radius` (in the Map header or on the line) now has 2 Units of corner radius. Before, it had the renderer's own look.

- `platform-radius: 0` still gives square corners. Only an unset radius changes.
- The Settings panel's Corner radius slider and the playground's slider show 2 when nothing is set, to match what is drawn.
- This replaces the "renderer's own look" default in `2026-12-28-platform-depth-and-corners-design.md`.

## Tests

- The label wrapping test expects `dat…` for the narrower name at the new margin.
- The iso-pixel extent test sets `platformRadius: 0`, because it checks a square voxel skin.

## Changelog

One line under Changes for the radius, one under Bug fixes for the name spacing.
