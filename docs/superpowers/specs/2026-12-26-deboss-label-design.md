# Deboss labels on Platforms, and a new NSG blue

## Problem Statement

A Platform's name is only a floating Label on the edge facing the viewer. In a diagram with many nested Platforms it is hard to tell which name belongs to which surface. Separately, the colour of the Azure Network Security Group is too bright next to the other Azure Platforms.

## Solution

Every Platform also gets a **deboss label**: its name cut into its top face in sharp lettering, along the edge from the bottom corner of the screen to the right corner, ending at the right corner. It can be turned off for the whole diagram or for one Platform. The NSG becomes a periwinkle blue.

## User Stories

1. As a diagram reader, I want each Platform's name cut into its surface, so that I can tell which name belongs to which Platform.
2. As a diagram reader, I want the lettering along the bottom-right edge, ending at the right corner, so that I always know where to look.
3. As a diagram reader, I want the lettering to move to whichever edge is bottom-right when the view is rotated, so that it stays readable.
4. As a diagram reader, I want sharp, debossed lettering in a shade of the Platform's own colour, so that it reads as part of the surface.
5. As a diagram reader, I want a long name to wrap and push upward, so that I can read all of it.
6. As a diagram author, I want the floating Label kept, so that nothing I rely on disappears.
7. As a diagram author, I want a "Deboss label" switch in Settings, Config, so that I can turn all of them off or on.
8. As a diagram author, I want a "Deboss label" checkbox in a Platform's Properties panel, so that I can switch one Platform on its own.
9. As a diagram author, I want one Platform's own choice to beat the diagram's, so that I can show just one while the rest are off.
10. As a diagram author, I want both choices written in the Source, so that a Share link and a Saved diagram keep them.
11. As a diagram author, I want Pictures to include deboss labels as shown on screen, so that exports match what I see.
12. As a diagram author, I want the lettering to follow the Label's font, so that the diagram looks consistent.
13. As a diagram author, I want Objects standing on the edge to cover the lettering, so that my layout does not move.
14. As a library user, I want the same Setting and Attribute to work without the playground, so that embedded diagrams can control it.
15. As a diagram author, I want to set the deboss letter size for the whole diagram, so that it suits the size of my Platforms.
16. As an Azure user, I want the NSG in a calmer blue, so that it sits well with the other Azure Platforms.

## Implementation Decisions

- **Which Nodes.** Every Platform, including an Object that is a Platform because it holds other Nodes. A Collapsed Platform has none. Words Objects and other Objects have none.
- **Text.** The Label's name only (the id when there is no Label), with no live metrics or status dot.
- **Placement.** On the top face, along the edge from the bottom corner to the right corner as seen on screen, reading left to right up that edge, right-aligned to the right corner. It is chosen again when the view rotates, in Iso and in Top view. One pure function chooses the edge and alignment from the face's corners, beside the existing function that places a Platform's floating Label.
- **Look of the lettering.** Flat, in one darker shade of the Platform's colour (a lighter one on a near-black Platform). No shadow or highlight. It uses the Platform's Label font, else the diagram's. (Changed after review: it was first debossed.)
- **Size and wrapping.** One letter height in Units on every Platform, 2 unless the diagram says otherwise. The last line sits on the edge and earlier lines move inward above it, all right-aligned. Lines break between words, and inside a word only when the word alone is too long. Text that still does not fit the top face ends with an ellipsis; on a small face the margins give way first, and a face that cannot hold even the ellipsis shows nothing. Nothing is painted outside the top face.
- **What covers it.** It is part of the face: Links lie over it, `text` Objects cover it, and a click or hover on it is one on the Platform.
- **One drawing for all Renderers.** It is painted by the shared flat-text module of the Three.js base, on the words layer, so no Renderer draws it itself and large-pixel Renderers keep it sharp.
- **Setting and Attribute.** `deboss: off` as a Setting in the Header turns every deboss label off. `deboss: off` or `deboss: on` as an Attribute on a Platform's line overrides the Setting for that Platform. The default is on. The Map carries both.
- **Size Setting.** `deboss-size: <number above 0>` in the Header sets the letter height in Units for every deboss label. There is no per-Platform size. It is separate from `text-size`, which is in px and sets the floating Labels. A "Deboss size" field in Settings, Config writes it; emptying the field removes it.
- **Playground.** A "Deboss label" toggle in Settings, Config writes the Setting. It is not a browser preference, unlike the meter and drawing switches beside it. A "Deboss label" checkbox in a Platform's Properties panel writes the Attribute, and writes nothing when the choice equals the diagram's.
- **NSG colour.** The `azure-nsg` Platform changes from `#50e6ff` to `#5b8def`.
- **Changelog.** `New features` gains a line for deboss labels, saying they are on by default. `Changes` gains a line for the NSG colour.
- **Glossary.** "Deboss label" is added.

## Testing Decisions

- A good test asserts what comes out of a public seam, not how it is painted.
- Placement: one test of the pure placement function at each view rotation, asserting the edge chosen and the right alignment. Prior art: the existing test that a Platform's Label goes on the edge facing the viewer.
- Source: extend the existing parse and edit tests so that the Setting and Attribute are read into the Map and written back (text in, edit, text out). The existing attribute examples cover a new Attribute the same way as the others.
- Screenshots in the Renderers, with `pnpm drive`, reviewed by a person. Tests cannot show that the lettering looks debossed or is readable, or that wrapping looks right.
- `pnpm drive smoke` after the Renderer change, and `pnpm format`, `pnpm lint`, `pnpm test`.

## Out of Scope

- Deboss labels on Collapsed Platforms or Objects.
- Settings for letter colour, edge or depth, and a letter size for one Platform.
- Moving or resizing anything to make room.
- Changing where the floating Label goes.

## Further Notes

- Diagrams already written will show deboss labels after this is released, because the default is on.
- A Platform's floating Label goes on the wider edge facing the viewer, which on some shapes and rotations is the debossed edge. Check this on the screenshots.
- A Platform's emblem stands near a corner and may cover part of the lettering.
- **Names.** On screen it is "Platform labels" (Settings toggle), "Platform label size" and "Platform label" (Properties checkbox); the Source keywords stay `deboss` and `deboss-size`. Where this spec says "deboss label", it means these. The Properties checkboxes are daisyUI `checkbox-sm` in a 44px row.
- **Properties panel.** A Node's fields below Type, ID and Label are in collapsible sections: "Label style", "Body style" (colours, opacity, reset), "Icons" and "Settings" (every tickbox). A section with nothing in it is left out.
- **Alignment, colour and size, for the diagram and for one Platform.** `deboss-align: left | center | right` (along the edge; `right` unless said), `deboss-color: <palette name, CSS colour or hex>` (else the shade of the Platform) and `deboss-size`. Each is a Setting in the Header and an Attribute on a Platform's line; the Platform's own wins. Wrapped lines align the same way as the block. Settings, Config has a control for each; a Platform's Properties panel has them in a "Platform label" section. This replaces "no per-Platform size" above.
