# Types and recolouring for people who extend Mariner

Status: asked for in conversation on 2026-12-24, after a documentation audit. Points marked † were not discussed: they are defaults chosen while writing this, and are open to change.

## Problem Statement

Writing the docs' "Extend" pages showed two gaps in the `mariner-js` package:

- `registerRenderer` and `registerEntities` are public, but the types of what they take are not. Someone writing a renderer has to dig its type out of `registerRenderer`'s own, and someone drawing an Entity type copies the drawing types out of the source by hand.
- A page can't change the colours of a built-in Renderer. `registerRenderer` needs the function that makes one, and the package doesn't give out the built-in ones.

## Solution

- Export the types.
- Add `recolourRenderer(from, changes)`, which registers a Renderer that draws as `from` does, in `from`'s Theme with `changes` made to it.

```ts
recolourRenderer("clean", { name: "brand", background: "#0b1f33", palette: { accent: "#ff6b35" } });
```

A Source can then say `renderer: brand`.

## User Stories

1. As a renderer author, I want to import the `Renderer` type, so that my editor checks and completes what I write.
2. As an author of Entity types, I want the types of a shared drawing, so that a mistake in one is caught before it is drawn.
3. As a site owner, I want a built-in look in my brand's colours, so that diagrams match my site.
4. As a site owner, I want to recolour a built-in Renderer under its own name, so that diagrams I already have change without an edit.
5. As a site owner, I want a misspelt Renderer name to be refused at once, so that I don't look for the fault in the diagram.

## Implementation Decisions

- New type exports: `Renderer`, `RendererEvents` and `ViewState`; `Gadget`, `Brush` and `Paint`. They keep the names they have in the source.†
- `Gadget`'s own `Point`, a triple, is not exported: the package already has a `Point`, `{ x, y }`.
- `changes` is what `extendTheme` takes, and is merged in the same way.
- `changes.name` names both the new Theme and the new Renderer. There is no third argument for a name.†
- Giving the name `from` has replaces that Renderer, as `registerRenderer` does. A diagram already drawn takes the new colours the next time its Map is set.
- An unknown `from` throws the error `render` shows for one: `Unknown renderer "…"`.
- iso-pixel draws a written colour in the nearest of its palette. A Renderer made from it does the same, and `linkColours` agrees.

## Testing Decisions

One test through the public API, in Node: a recoloured Renderer draws with the merged Theme, one made from iso-pixel still matches written colours to the palette, and an unknown name throws. By running it: a recoloured built-in look in a browser.

## Found on the way

Building a real Docusaurus site for the docs showed that `dist` refers to `../fonts/departure-mono-latin-400-normal.woff2`, which was not published. Webpack and Rspack refuse to build a site with it, and other sites drew labels in another font. The build now copies `fonts/`, with its licence, beside `dist`, and the package publishes it.

The remark plugin's header said that it serves Docusaurus. It can't: Docusaurus's theme drops the `<pre>` that the plugin makes. The header no longer says so, and the docs show a component to use there.

Checked by installing the packed package in a new Docusaurus site and a new Astro one.

## Out of Scope

- A way to get at the built-in Renderers' Themes, or the functions that make them.
- Changing the shapes of a built-in look from a page.
- Helpers such as `lamp` and `vents` from the shared drawings.
- Picking Themes in the playground.
