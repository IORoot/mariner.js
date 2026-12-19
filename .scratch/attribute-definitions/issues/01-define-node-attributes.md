# 01: Define the attribute module and move node attributes onto it

**What to build:** A single core module that defines each Attribute and Setting once (name, accepted places, value rule, Map field, how it is written and removed), plus the shared list-editing helper. Move object (Node) attributes onto it, reading and writing, with no change to the Map, accepted text or error messages. Nodes only in this ticket.

Spec: `docs/superpowers/specs/2026-12-19-attribute-definitions-design.md`

**Blocked by:** none

**Status:** ready-for-agent

- [ ] Every Node attribute is defined in the new module and nothing else restates it for reading or writing
- [ ] Parse output, Map snapshots and existing text-edit tests are unchanged
- [ ] Error messages and positions for node attribute mistakes are unchanged
