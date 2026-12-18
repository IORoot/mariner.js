import { expect, test } from "vitest";
import { createView, type Camera, type ElementRef, highlighted, type InfraMap, parse, registerEntities, type Renderer, type Theme, type ViewState } from "../src/index.ts";

const entity = { size: { width: 4, depth: 4, height: 4 }, colourRoles: ["body"] };
registerEntities({ types: { server: entity, region: entity, vpc: entity } });

/** A renderer that only remembers what it was told. */
const fakeRenderer = () => {
  const listeners = new Map<string, Set<(payload: never) => void>>();
  const renderer = {
    drawn: undefined as ViewState | undefined,
    map: undefined as InfraMap | undefined,
    disposed: false,
    /** Every selection it has been told to show. */
    shown: [] as (ElementRef | null)[],
    emit(event: string, payload: unknown) {
      for (const listener of listeners.get(event) ?? []) listener(payload as never);
    },
    mount() {},
    update(map: InfraMap, viewState: ViewState) {
      renderer.map = map;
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

test("a saved camera is restored on load, and again only when the header changes it", async () => {
  const source = (zoom: number) => parse(`%%{ camera: 3,-2,${zoom},90 }%%\nserver a`);
  const renderer = fakeRenderer();
  const view = createView({ element: {} as HTMLElement, renderer: renderer as Renderer, theme: {} as Theme, map: await source(2) });
  expect(renderer.drawn!.camera).toEqual({ panX: 3, panY: -2, zoom: 2, yaw: 90 });

  // Moving about is temporary: typing doesn't snap the view back.
  const moved: Camera = { panX: 0, panY: 0, zoom: 1, yaw: 10 };
  renderer.emit("camera", moved);
  view.setMap(await source(2));
  view.setMap(await parse("server a"));
  expect(view.getViewState().camera).toEqual(moved);
  view.setMap(await source(4));
  expect(view.getViewState().camera.zoom).toBe(4);
});

test("collapsing by double-click hides a container's contents and re-attaches its links, leaving the Map alone", async () => {
  const source = (flag = "") =>
    [
      "region r {",
      `  vpc v ${flag} {`,
      "    server a",
      "    server b",
      "  }",
      "  server c",
      "}",
      "server out",
      "a --> b",
      "v --> a",
      "out --> a : in",
      "b --> c",
      "v --> v",
    ].join("\n");
  const map = await parse(source("[collapsed, walls]"));
  const before = structuredClone(map);
  const renderer = fakeRenderer();
  const view = createView({ element: {} as HTMLElement, renderer: renderer as Renderer, theme: {} as Theme, map });
  const open = (id: string) => renderer.emit("doubleClick", { kind: "node", id });
  const drawn = () => renderer.map!.nodes.map((node) => node.id);
  const links = () => renderer.map!.links.map(({ from, to }) => `${from}>${to}`);

  // `[collapsed]` sets the starting state: a block in the middle of where the platform was.
  expect(view.getViewState().collapsed).toEqual(["v"]);
  expect(drawn()).toEqual(["r", "v", "c", "out"]);
  const [platform, block] = [map.nodes[1]!, renderer.map!.nodes[1]!];
  expect(block.childCount).toBe(2);
  expect(block.walls).toBe(true);
  expect(block.size.width).toBeLessThanOrEqual(4);
  expect(block.position.x).toBe(platform.position.x + Math.floor((platform.size.width - block.size.width) / 2));
  // Links into it end on its edge, under their own ids; those inside it are gone.
  expect(links()).toEqual(["out>v", "v>c", "v>v"]);
  expect(renderer.map!.links[0]).toMatchObject({ id: "out>a", label: "in" });
  const end = renderer.map!.links[0]!.path.at(-1)!;
  const { position, size } = block;
  expect([position.x, position.x + size.width, position.y, position.y + size.depth]).toContain(
    end.x === position.x || end.x === position.x + size.width ? end.x : end.y,
  );

  open("v");
  expect(view.getViewState().collapsed).toEqual([]);
  expect(renderer.map).toEqual(map);

  // At any depth; a container inside a collapsed one keeps its own state.
  open("v");
  open("r");
  expect(drawn()).toEqual(["r", "out"]);
  expect(links()).toEqual(["out>r"]);
  renderer.emit("click", { kind: "node", id: "r" });
  open("r");
  expect(drawn()).toEqual(["r", "v", "c", "out"]);
  // An entity has nothing to collapse.
  open("c");
  expect(view.getViewState().collapsed).toEqual(["v"]);

  // A re-parse keeps what was clicked, unless the text's own flag changed.
  open("v");
  view.setMap(await parse(source("[collapsed]")));
  expect(view.getViewState().collapsed).toEqual([]);
  view.setMap(await parse(source()));
  open("r");
  view.setMap(await parse(source("[collapsed]")));
  expect(view.getViewState().collapsed).toEqual(["r", "v"]);
  // What can no longer be seen can't stay selected.
  view.setMap(map);
  renderer.emit("click", { kind: "node", id: "c" });
  open("r");
  open("r");
  expect(view.getViewState().selection).toBeNull();
  expect(map).toEqual(before);
});
