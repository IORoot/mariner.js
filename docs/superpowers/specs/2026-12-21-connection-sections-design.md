# Connection properties in collapsible sections

The selected-connection panel groups its fields into four collapsible sections, styled like the existing `Label style` section (a closed `<details>` with a summary):

- **Label**: label text, then the label style (link, position, offsets, font, font size, padding, text colour, background colour) and `Reset label style`.
- **Line**: type (`line`), thickness, colour.
- **Arrow heads**: ends (`arrowheads`), size (`arrowSize`), colour.
- **Traffic**: type (`traffic`), thickness (`trafficWidth`), colour, opacity.

`Reset style` and `Reset route` stay below the sections, unchanged.

Arrowheads have no colour of their own in the Map, so the Arrow heads colour is the connection's `color`, the same value the Line colour writes. Both pickers show the same value and either one changes it. No Map, edit or renderer change: this is panel layout only.

Verify: the panel's fields still write the same edits as before (the existing edit and attribute tests cover them), and the sections reopen after a refill as `Label style` does. Run typecheck, tests and formatting.
