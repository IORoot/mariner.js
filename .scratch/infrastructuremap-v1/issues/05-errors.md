# 05: Errors

**What to build:** A mistake in the diagram text produces a clear error with line, column and message. In the playground the error is underlined in the editor and the last diagram that worked stays on screen. When embedded, a broken diagram shows a pixel-style error box instead of throwing an exception.

Spec: `docs/superpowers/specs/2026-12-18-infrastructuremap-design.md`

**Blocked by:** 01

**Status:** ready-for-agent

- [x] Parse errors carry the line, column and a readable message, and are returned as typed errors
- [x] The playground underlines the error and keeps the last working render on screen
- [x] Embedded rendering of bad text shows an error box and never throws
