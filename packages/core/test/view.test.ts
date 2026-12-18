import { expect, test } from "vitest";
import { createView, type ElementRef, highlighted, parse, type Renderer, type RendererEvents } from "../src/index.ts";

/** A renderer that only records the selection it is told to show, and lets the test click. */
const fakeRenderer = () => {
  let click: (ref: RendererEvents["click"]) => void = () => {};
  const shown: (ElementRef | null)[] = [];
  const renderer: Renderer = {
    mount() {},
    update: (_map, viewState) => void shown.push(viewState.selection),
    setSelection: (selection) => void shown.push(selection),
    getCamera: () => ({ panX: 0, panY: 0, zoom: 1, yaw: 0 }),
    setCamera() {},
    on(event, listener) {
      if (event === "click") click = listener as typeof click;
      return () => {};
    },
    dispose() {},
  };
  return { renderer, shown, click: (ref: ElementRef | null) => click(ref) };
};

test("clicking selects, empty space clears, and a selection dies with its element", async () => {
  const map = await parse("server a\nserver b\nserver c\na --> b\nc --> a\nb --- c");
  const { renderer, shown, click } = fakeRenderer();
  const view = createView({ element: {} as HTMLElement, renderer, theme: { name: "t", background: "#000", outline: "#000", palette: {}, shades: {} }, map });
  const a: ElementRef = { kind: "node", id: "a" };

  click(a);
  expect(view.getViewState().selection).toEqual(a);
  view.setMap(map);
  expect(shown.at(-1)).toEqual(a);
  click(null);
  expect(shown.at(-1)).toBeNull();

  click(a);
  view.setMap(await parse("server b"));
  expect(view.getViewState().selection).toBeNull();
  expect(shown.at(-1)).toBeNull();

  // A node takes its links and their far ends with it; a link takes just its own ends.
  const [ab, ca] = map.links.map((link) => link.id);
  expect(highlighted(map, a)).toEqual({ nodes: new Set(["a", "b", "c"]), links: new Set([ab, ca]) });
  expect(highlighted(map, { kind: "link", id: ab! })).toEqual({ nodes: new Set(["a", "b"]), links: new Set([ab]) });
  expect(highlighted(map, null)).toEqual({ nodes: new Set(), links: new Set() });
});
