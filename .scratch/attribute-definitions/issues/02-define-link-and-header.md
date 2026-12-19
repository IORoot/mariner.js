# 02: Move link attributes, link writing and header settings onto the module

**What to build:** Link attributes, the Header's settings and the Link statement writer read and write through the same module. The second copy of a Link's attribute list is removed, but Link edits still rewrite the whole line for now: behaviour is otherwise unchanged.

Spec: `docs/superpowers/specs/2026-12-19-attribute-definitions-design.md`

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] No attribute name for links or the Header is restated outside the module
- [ ] Parse output, Map snapshots and existing text-edit tests are unchanged
- [ ] Error messages and positions for link and Header mistakes are unchanged
- [ ] Accepted quirks are kept, e.g. object colours refuse opacity and line colours accept it
