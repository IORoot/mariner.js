# mariner-js

Isometric infrastructure diagrams with live data, from code. Describe servers, databases, links and platforms as text, and mariner-js draws them in 3D with Three.js. Values such as CPU, memory, disk and bandwidth can be sent to a diagram over HTTP.

**[Try it in the playground](https://marinerjs.com/playground/)** · [Docs](https://marinerjs.com)

```sh
npm install mariner-js
```

## Draw the blocks on a page

`run()` finds every ` ```mariner ` block on the page and draws it in place:

```js
import { run } from "mariner-js";

await run();
```

## Turn text into a map

`parse()` returns the map that the renderers draw, which is plain JSON:

```js
import { parse } from "mariner-js";

const map = await parse(`
server web "**Web** server"
database db
web ==> db [id: wan1]
`);
```

## Draw one diagram

`render()` draws into an element, which needs a size. Give it the text, or a map you have already parsed, which is drawn as it is and not laid out a second time:

```js
import { render } from "mariner-js";

const view = await render(map, document.querySelector("#diagram"));
```

If the diagram can't be drawn, the element shows the error and `view` is `undefined`.

## Levels and layers

A diagram with `level` and `layer` blocks shows one layer of one level at a time, starting with the first. Drive it from your page:

```js
view.levels(); // [{ name, layers: [{ name, nodes, links }] }]
view.on("show", ({ level, layer }) => {}); // another one is on screen
await view.show(1, 0); // fades over, keeping the camera and closed platforms
view.current(); // the one last asked for; view.onScreen() is the one drawn
```

In an editable view each `edit` has `where`, the level and layer it was made on, and `editSource` writes it there: a new link goes to that layer and a new node to its level, and renaming or deleting a node reaches every layer of its level. Give `sourceSpans` the same `{ level, layer }` as its fourth argument.

Live values can be sent for any level or layer, and show with their true age when you switch to it. An unnamed link between two ground points is numbered per layer (`connection1`), so a value for it shows on every link with that number: give a link an `[id: …]` to address it alone.

## Markdown

`mariner-js/markdown-it` and `mariner-js/remark` turn ` ```mariner ` fences into blocks that `run()` draws, for markdown-it and remark pipelines such as VitePress and Astro.

## Text on the diagram

`text` is an object that is only words, lying on the ground at the diagram's angle. It says what its label says, in Markdown or HTML, inside a box of the size you give it:

```mariner
text note1 "**Remember**\nback up nightly" [size: 20x8, text-color: navy]
```

## Live values

`mariner-js/update-server` provides a reference update server. It accepts batches of values at `/update` and streams each accepted one to open pages with `connectUpdates()`. A page applies the updates it receives, so a diagram shows what the most recent batch said.

## Connections

`a --> b`, `a <--> b`, `a --- b`, `a -.-> b` and `a ==> b` draw a connection, and either end may be a ground point, `x,y`. Each end takes its own shape, colour and size, so one end can differ from the other:

```mariner
server web
database db
web --> db [start-head: circle, start-head-color: red, end-head: diamond-open, end-head-size: 1.2]
```

Shapes are `none`, `arrow`, `open`, `triangle`, `diamond`, `diamond-open`, `circle`, `circle-open`, `square`, `square-open`, `cross`, and the entity relationship markers `one`, `only-one`, `zero-or-one`, `many`, `one-or-many` and `zero-or-many`. Mermaid's relationship operators, such as `customer ||--o{ order : places`, draw the same markers. The repository README lists every attribute.

## Links

- Source and issues: https://github.com/IORoot/mariner.js

## License

MIT
