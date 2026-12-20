# Adding a render option

A render option is a setting such as `background`, `meter` or `animate`: the playground sets it, and the diagram reads it. Each one passes through these places, in order:

1. `packages/core/src/renderer.ts`: the type the renderer reads, e.g. `ViewState` and `Backdrop`.
2. `packages/core/src/view.ts`: `ViewOptions` for the start value, and a `View` method to change it later, which redraws.
3. `packages/mariner/src/index.ts`: `RenderOptions` (with its doc comment), the `createView` call, and `setMap`, which compares the new value with the last one before calling the view. Re-export the type from the `@mariner/core` import list.
4. `packages/renderer-three-base/src/index.ts`: where `update()` or `draw()` reads it.
5. `packages/playground/src/toolbar.ts`: `settings()` returns it from the UI, if the playground exposes one. The UI goes in `packages/playground/index.html`.

Check with `pnpm typecheck`, then `pnpm drive steps.json` to see the result in the browser.
