# Zoom further in

## Problem

The view stops zooming in at 16× (`MAX_ZOOM` in `packages/renderer-three-base/src/controls.ts`). The MCP `set_camera` tool also rejects zoom above 16. Users want to zoom in further to inspect small detail, such as the outer part of a connection.

## Decision

- Raise the ceiling to 64×, in both the wheel/pinch clamp and the MCP schema.
- The minimum (0.1×) stays as it is.

## Verification

- Typecheck, the full test suite and `pnpm format:check`.
- `pnpm drive smoke` for all renderers.
- A zoomed render at 64× to confirm the view still draws.

This does not prove that every renderer looks right at 64×. Their line widths are in world units and only the screen scale changes.
