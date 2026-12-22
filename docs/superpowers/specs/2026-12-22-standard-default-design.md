# Standard is the default renderer

A Source whose header names no renderer is drawn by `standard`, the style renderer, instead of `iso-lowpoly`. `iso-lowpoly` stays registered and is still named by any header that asks for it.

Changes: the default in `packages/mariner/src/index.ts`, the reference text that says which renderer is used without a header, and the plugin test's fallback. Diagrams that already name a renderer are unaffected.

Verify: the mariner and playground tests, typecheck and formatting.
