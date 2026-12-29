# `deboss` becomes `top-label` — design

## Problem Statement

`deboss` never said what it does, and flat shapes are about to have the same thing: a Label's name written on the top face.

## Solution

One word everywhere: `top-label`, with `top-label-size`, `top-label-align` and `top-label-color`.

## Implementation Decisions

- The parser reads the four old names as the new ones. Nothing else in the code knows them.
- An Edit that changes a setting written under its old name writes the new one. Nothing is rewritten otherwise, so opening a diagram doesn't change its Source.
- The Map's fields (`topLabel`, `topLabelSize`, `topLabelAlign`, `topLabelColor`), the Edits and the exports are renamed with no alias: the library is before 1.0.
- `platform-depth` and `platform-radius` keep their names.
- Old specs and changelog entries keep the word they were written with.

## Testing Decisions

- The existing edit tests, with the new names, and one with a Source in the old ones: read, then changed a setting at a time.

## Out of Scope

- The separate docs site.
