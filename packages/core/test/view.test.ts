import { expect, test } from "vitest";
import { createView, type Camera, type ElementRef, highlighted, parse, registerEntities, type Renderer, type Theme, type ViewState } from "../src/index.ts";

registerEntities({ types: { server: { size: { width: 4, depth: 4, height: 4 }, colourRoles: ["body"] } } });

/** A renderer that only remembers what it was told. */
const fakeRenderer = () => {
  const listeners = new Map<string, Set<(payload: never) => void>>();
  const renderer = {
    drawn: undefined as ViewState | undefined,
    disposed: false,
    /** Every selection it has been told to show. */
    shown: [] as (ElementRef | null)[],
    emit(event: string, payload: unknown) {
      for (const listener of listeners.get(event) ?? []) listener(payload as never);
    },
    mount() {},
    update(_map: unknown, viewState: ViewState) {
      renderer.drawn = viewState;
      renderer.shown.push(viewState.selection);
    },
    setEditable() {},
    locate: () => undefined,
    setSelection: (selection: ElementRef | null) => void renderer.shown.push(selection),
    getCamera: () => renderer.drawn!.camera,
    setCamera() {},
    exportPng: async () => new Blob(),
    on(event: string, listener: (payload: never) => void) {
      const set = listeners.get(event) ?? new Set();
      listeners.set(event, set.add(listener));
      return () => void set.delete(listener);
    },
    dispose() {
      renderer.disposed = true;
    },
  };
  return renderer;
};

test("switching renderer keeps the view state and the listeners", async () => {
  const [first, second] = [fakeRenderer(), fakeRenderer()];
  const view = createView({
    element: {} as HTMLElement,
    renderer: first as Renderer,
    theme: {} as Theme,
    map: await parse(""),
  });
  const clicks: (ElementRef | null)[] = [];
  const hovers: (ElementRef | null)[] = [];
  view.on("click", (ref) => clicks.push(ref));
  view.on("hover", (ref) => hovers.push(ref))();
  const camera: Camera = { panX: 3, panY: -2, zoom: 2, yaw: 90 };
  first.emit("camera", camera);
  const before = view.getViewState();

  view.setRenderer(second as Renderer);

  expect(first.disposed).toBe(true);
  expect(second.drawn).toEqual(before);
  expect(second.drawn!.camera).toEqual(camera);
  second.emit("click", null);
  second.emit("hover", null);
  second.emit("camera", { ...camera, yaw: 0 });
  expect(clicks).toEqual([null]);
  expect(hovers).toEqual([]);
  expect(view.getViewState().camera.yaw).toBe(0);
});

test("clicking selects, empty space clears, and a selection dies with its element", async () => {
  const map = await parse("server a\nserver b\nserver c\na --> b\nc --> a\nb --- c");
  const renderer = fakeRenderer();
  const shown = renderer.shown;
  const click = (ref: ElementRef | null) => renderer.emit("click", ref);
  const view = createView({ element: {} as HTMLElement, renderer: renderer as Renderer, theme: {} as Theme, map });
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
