# Dimming: click a connection or object to see what it touches

## Why

A busy diagram is hard to read when every object and line is at full strength. Clicking one thing should show what it is connected to, by dimming everything else.

Today the highlight rules already exist in `packages/core/src/highlight.ts`: a selected object lights its links and the objects at their far ends, and a selected link lights its two ends. The dim effect (`fadeUnlit` in `packages/renderer-three-base/src/fade.ts`) also exists, but it only runs when the app calls `view.pick` (`packages/core/src/view.ts`). A plain click lights the neighbours and dims nothing. This change makes a plain click dim the rest, behind a setting.

## What it does

- **A plain click** on an object or a connection lights its highlight (as today) and dims everything outside it, using the existing `fadeUnlit`. Labels dim too.
- **Several items selected** (Ctrl/Cmd-click or lasso) light the union of each item's highlight.
- **Clearing:** a click on empty canvas or the Escape key clears the selection and restores full strength. Hover does nothing.
- **`view.pick` is unchanged.** It keeps its current dimming whatever the setting is.

## The setting

On by default.

| Setting | Where | Default | Choices |
|---|---|---|---|
| `dimming` | `RenderOptions` (library), playground toolbar | on | on / off |
| Reach | same two places | direct neighbours | direct neighbours (one link away) / whole chain |
| Opacity | same two places | 20% | slider 0% to 100% |

- **Direct neighbours:** the existing one-hop highlight.
- **Whole chain:** follow each link to its far end, then that object's links, until no new links are reached. Objects reached through `alsoIn` (platforms) count, as they do today.
- **Opacity** is the opacity of what a plain selection leaves out. 20% is the default, the same as a pick.
- **Playground:** the three settings sit in the toolbar and are saved in `localStorage` like the existing meter and background settings. The library takes them as `RenderOptions` and does not persist them.

## Where the change goes

- `packages/core/src/highlight.ts`: add the whole-chain reach to the highlight rule, keeping direct neighbours as the default. This is the only place the highlight set is computed.
- `packages/renderer-three-base/src/index.ts` (click handling around line 785): when `dimming` is on, a plain click sets the picked state so `fadeUnlit` runs, using the dim strength as the faded opacity.
- `packages/renderer-three-base/src/fade.ts`: take the opacity as a parameter instead of a fixed value.
- `packages/mariner/src/index.ts`: add the three options to `RenderOptions` and pass them through `setMap`.
- Playground toolbar and its `localStorage` keys, following the existing meter and background settings.
- Clearing: an empty-canvas click and Escape clear the selection through the existing `View` state.

The project's five-place rule for render options (`docs/agents/render-options.md`) applies to the `dimming` option. The implementation checks that list.

## Verification

- **Unit test** for the highlight rule in `core/src/highlight.ts`: direct neighbours, whole chain, a link selection, and a multi-selection union. A small Map as input, checking which objects and links are returned. This is the only new test, and it is written first.
- **By hand:** `pnpm drive smoke` (no console errors across renderers), then a `steps.json` run that clicks a connection and an object and takes screenshots, to check the look.

**What the tests cannot prove:** that the faded look is right on screen. The project rules rule out screenshot tests, so that check is by eye, from the `steps.json` screenshots.

## Out of scope

- Hover highlighting.
- Changing `view.pick` behaviour.
- Saving the setting in the library.
- Any change to the highlight colours.

## Addendum: selecting a platform

Selecting a platform dims everything that is not on it. Lit: the platform, everything on it (its children, anything nested in them, and objects that stand on it through `also-in`), and the connections whose two ends are both lit. Connections to objects off the platform dim, as do those objects.

This replaces the neighbour rule for a platform. Reach (direct or whole chain) does not apply to a platform. A platform inside another platform counts as on it. Multi-selection still takes the union of each item's highlight, so a platform in a selection lights its contents, and the other items light their own highlight.
