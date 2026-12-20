# mariner-js

Draw infrastructure diagrams from plain text. Write a Mermaid-style description of servers, databases, links and platforms, and mariner-js draws it as an isometric 3D scene with Three.js. Diagrams can show live values, such as CPU, RAM, disk and bandwidth, sent to them over HTTP.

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

## Markdown

`mariner-js/markdown-it` and `mariner-js/remark` turn ` ```mariner ` fences into blocks that `run()` draws, for markdown-it and remark pipelines such as VitePress and Astro.

## Live values

`mariner-js/update-server` provides a reference update server. It accepts batches of values at `/update` and streams each accepted one to open pages with `connectUpdates()`. A page applies the updates it receives, so a diagram shows what the most recent batch said.

## Links

- Source and issues: https://github.com/IORoot/mariner.js

## License

MIT
