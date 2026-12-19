# 04: Link edits change only what they touch

**What to build:** Editing a Link's direction, Label, Loose end, Route, colour, traffic or look changes only that part of its line, so order and spacing of its other attributes survive. A new attribute goes after the existing ones. Brackets go when the last attribute does.

Spec: `docs/superpowers/specs/2026-12-19-attribute-definitions-design.md`

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] Restyling keeps the order and spacing of a line's other attributes
- [ ] A dragged or reshaped Route leaves the other attributes as typed
- [ ] Expectations that relied on the old reordering are updated here, and only here
- [ ] Comments on a line survive every edit
