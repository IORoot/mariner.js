import { expect, test, vi } from "vitest";
import {
  createView,
  type Camera,
  type ElementRef,
  highlighted,
  type MarinerMap,
  parse,
  parseTimings,
  registerEntities,
  type Renderer,
  type Theme,
  type ViewState,
} from "../src/index.ts";

// The panel needs a real DOM: `pnpm drive smoke` checks it.
vi.mock("../src/panel.ts", () => ({ createPanel: () => ({ draw() {}, dispose() {} }) }));

const entity = { size: { width: 4, depth: 4, height: 4 }, colourRoles: ["body"] };
registerEntities({ types: { server: entity, region: entity, vpc: entity } });

/** A renderer that only remembers what it was told. */
const fakeRenderer = () => {
  const listeners = new Map<string, Set<(payload: never) => void>>();
  const renderer = {
    drawn: undefined as ViewState | undefined,
    map: undefined as MarinerMap | undefined,
    disposed: false,
    /** Every selection it has been told to show. */
    shown: [] as (ElementRef | null)[],
    emit(event: string, payload: unknown) {
      for (const listener of listeners.get(event) ?? []) listener(payload as never);
    },
    mount() {},
    update(map: MarinerMap, viewState: ViewState) {
      renderer.map = map;
      renderer.drawn = viewState;
      renderer.shown.push(viewState.selection);
    },
    setEditable() {},
    locate: () => undefined,
    project: () => undefined,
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
  // This one ignores what it is asked for.
  await expect(view.exportPng({ area: "whole", scale: 1, format: "svg" })).rejects.toThrow("another format");
});

test("clicking selects, empty space clears, a selection dies with its element, and dimming starts from the view's options", async () => {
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

  // Dimming, its reach and its opacity start from the view's options and carry to the renderer on a plain click.
  const dimmed = fakeRenderer();
  const dimView = createView({
    element: {} as HTMLElement,
    renderer: dimmed as Renderer,
    theme: {} as Theme,
    map,
    dimReach: "chain",
    dimOpacity: 0.5,
  });
  dimmed.emit("click", a);
  expect(dimmed.drawn?.dimming).not.toBe(false);
  expect(dimmed.drawn).toMatchObject({ dimReach: "chain", dimOpacity: 0.5 });
  dimView.setDimming(false);
  expect(dimmed.drawn?.dimming).toBe(false);
  dimView.setDimming(true);
  expect(dimmed.drawn?.dimming).toBe(true);
  dimView.setDimReach("neighbours");
  expect(dimmed.drawn?.dimReach).toBe("neighbours");
  dimView.setDimOpacity(1);
  expect(dimmed.drawn?.dimOpacity).toBe(1);
});

test("the highlight reaches direct neighbours by default, or the whole chain, and a platform's objects with them", async () => {
  const map = await parse("server a\nserver b\nserver c\nserver d\na --> b\nb --> c\nc --> d");
  const a: ElementRef = { kind: "node", id: "a" };
  const d: ElementRef = { kind: "node", id: "d" };
  const [ab, bc, cd] = map.links.map((link) => link.id);
  const lit = (selection: ElementRef | null, chain = false) => highlighted(map, selection, undefined, { chain });

  expect(lit(a)).toEqual({ nodes: new Set(["a", "b"]), links: new Set([ab]) });
  expect(lit(a, true)).toEqual({ nodes: new Set(["a", "b", "c", "d"]), links: new Set([ab, bc, cd]) });
  expect(lit({ kind: "link", id: bc! }, true)).toEqual({
    nodes: new Set(["b", "c", "a", "d"]),
    links: new Set([ab, bc, cd]),
  });
  expect(lit(d, true).nodes).toEqual(new Set(["a", "b", "c", "d"]));
  // Several picked together light the union of each one's highlight: a's and d's, not b's link to c.
  expect(highlighted(map, null, ["a", "d"])).toEqual({
    nodes: new Set(["a", "b", "c", "d"]),
    links: new Set([ab, cd]),
  });
  // A platform lights what is on it (its children and the also-in objects), and nothing that is off it.
  const shared = await parse("region r {\n  server x\n}\nserver a [also-in: r]\nserver b\nx --> a\na --> b");
  const platform: ElementRef = { kind: "node", id: "r" };
  const xa = shared.links.find((link) => link.from === "x")!.id;
  expect(highlighted(shared, platform, undefined, { chain: true })).toEqual({
    nodes: new Set(["r", "x", "a"]),
    links: new Set([xa]),
  });
});

test("a saved camera is restored on load, and again only when the header changes it", async () => {
  const source = (zoom: number) => parse(`%%{ camera: 3,-2,${zoom},90 }%%\nserver a`);
  const renderer = fakeRenderer();
  const view = createView({
    element: {} as HTMLElement,
    renderer: renderer as Renderer,
    theme: {} as Theme,
    map: await source(2),
  });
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
  const map = await parse(source("[collapsed]"));
  const before = structuredClone(map);
  const renderer = fakeRenderer();
  const view = createView({ element: {} as HTMLElement, renderer: renderer as Renderer, theme: {} as Theme, map });
  const open = (id: string) => renderer.emit("doubleClick", { kind: "node", id });
  const drawn = () => renderer.map!.nodes.map((node) => node.id);
  const links = () => renderer.map!.links.map(({ from, to }) => `${from}>${to}`);
  const searched = () => parseTimings(renderer.map!)!.statesSearched;

  // `[collapsed]` sets the starting state: a block in the middle of where the platform was.
  expect(view.getViewState().collapsed).toEqual(["v"]);
  expect(drawn()).toEqual(["r", "v", "c", "out"]);
  const [platform, block] = [map.nodes[1]!, renderer.map!.nodes[1]!];
  expect(block.childCount).toBe(2);
  expect(block.size.width).toBeLessThanOrEqual(4);
  expect(block.position.x).toBe(platform.position.x + Math.floor((platform.size.width - block.size.width) / 2));
  // Links into it end on its edge, under their own ids; those inside it are gone.
  expect(links()).toEqual(["out>v", "v>c", "v>v"]);
  expect(searched()).toBeGreaterThan(0);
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
  // Its Routes are known from the first time.
  expect(links()).toEqual(["out>v", "v>c", "v>v"]);
  expect(renderer.map!.links[0]!.path.at(-1)).toEqual(end);
  expect(searched()).toBe(0);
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

  // The same by call: all or none, and only for a platform with something on it.
  view.setCollapsed(["v", "r"], true);
  expect(view.getViewState().collapsed).toEqual(["v", "r"]);
  expect(drawn()).toEqual(["r", "out"]);
  view.setCollapsed(["r"], false);
  view.setCollapsed(["v", "v"], false);
  expect(view.getViewState().collapsed).toEqual([]);
  expect(renderer.map).toEqual(map);
  expect(() => view.setCollapsed(["r", "nope"], true)).toThrow('There is no Node "nope"');
  expect(() => view.setCollapsed(["r", "c"], true)).toThrow('"c" is not a Platform');
  expect(() => view.setCollapsed(["c"], false)).toThrow('"c" is not a Platform');
  expect(view.getViewState().collapsed).toEqual([]);
  expect(map).toEqual(before);

  view.select("r");
  expect(view.getViewState().selection).toEqual({ kind: "node", id: "r" });
  view.setCollapsed(["v"], true);
  expect(() => view.select("a")).toThrow('"a" is hidden inside Collapsed "v"');
  expect(() => view.select("nope")).toThrow('There is no Node or Link "nope"');
  expect(view.getViewState().selection).toEqual({ kind: "node", id: "r" });
  view.select();
  expect(view.getViewState().selection).toBeNull();
  expect(() => view.focus("a")).toThrow('"a" is hidden inside Collapsed "v"');
  expect(() => view.focus("nope")).toThrow('There is no Node "nope"');
});

test("focusing on a node puts its middle in the middle of the view, keeping the angle", async () => {
  const map = await parse("region r [size: 40x40] {\n  server a [at: 2,2]\n  server b [at: 30,20]\n}");
  const element = { clientWidth: 800, clientHeight: 600 } as HTMLElement;
  const view = createView({ element, renderer: fakeRenderer() as Renderer, theme: {} as Theme, map });
  const [region, b] = [map.nodes[0]!, map.nodes[2]!];
  const offset = (axis: "x" | "y", size: "width" | "depth") =>
    b.position[axis] + b.size[size] / 2 - (region.position[axis] + region.size[size] / 2);

  // From straight above, height makes no difference.
  view.setCamera({ panX: 0, panY: 0, zoom: 1, yaw: -45, pitch: 90 });
  view.focus("b");
  const top = view.getViewState().camera;
  expect(top).toMatchObject({ yaw: -45, pitch: 90, zoom: 3 });
  expect(top.panX).toBeCloseTo(offset("x", "width"));
  expect(top.panY).toBeCloseTo(offset("y", "depth"));

  // At an angle, what is aimed at on the ground is behind the node's middle.
  view.setCamera({ panX: 0, panY: 0, zoom: 1, yaw: 0 });
  view.focus("b");
  const iso = view.getViewState().camera;
  // True isometric: each ground axis moves by the height of the middle.
  const behind = b.position.z + b.size.height / 2;
  expect(iso.panX).toBeCloseTo(offset("x", "width") - behind);
  expect(iso.panY).toBeCloseTo(offset("y", "depth") - behind);

  // "Reset view" goes back to what the page set, not to what was focused.
  expect(view.getViewState().home).toEqual({ panX: 0, panY: 0, zoom: 1, yaw: 0 });

  // Zoomed out as far as it takes for a big node to fit.
  view.focus("r");
  expect(view.getViewState().camera.zoom).toBeLessThan(3);
  expect(map.header).toBeUndefined();
});

test("picking lights only what it names, until something is selected some other way", async () => {
  const map = await parse("region r {\n  server a\n}\nserver b\nserver c\na --> b\nb --> c");
  const renderer = fakeRenderer();
  const view = createView({ element: {} as HTMLElement, renderer: renderer as Renderer, theme: {} as Theme, map });
  const [a, b, r]: ElementRef[] = ["a", "b", "r"].map((id) => ({ kind: "node", id }));
  const [ab, bc]: ElementRef[] = map.links.map(({ id }) => ({ kind: "link", id }));
  const lit = () => {
    const state = view.getViewState();
    const { nodes, links } = highlighted(map, state.selection, state.group, state);
    return [...nodes, ...links];
  };

  // One is an ordinary selection, but a Platform lights nothing on it and a Link no end Nodes.
  view.pick([r!]);
  expect(view.getViewState().selection).toEqual(r);
  expect(lit()).toEqual(["r"]);
  view.pick([ab!]);
  expect(view.getViewState().selection).toEqual(ab);
  expect(lit()).toEqual([ab!.id]);

  // Several mix Nodes and Links, and what isn't there is dropped.
  view.pick([a!, b!, bc!, { kind: "node", id: "nope" }]);
  expect(view.getViewState()).toMatchObject({ selection: null, group: ["a", "b"], groupLinks: [bc!.id] });
  expect(lit()).toEqual(["a", "b", bc!.id]);
  view.setMap(map);
  expect(lit()).toEqual(["a", "b", bc!.id]);

  // A click in the diagram brings the neighbours back and drops the Links.
  renderer.emit("click", a!);
  expect(view.getViewState()).not.toHaveProperty("alone");
  expect(view.getViewState()).not.toHaveProperty("groupLinks");
  expect(lit()).toEqual(["a", "b", ab!.id]);
  view.pick([a!, ab!]);
  renderer.emit("toggle", b!);
  expect(view.getViewState()).toMatchObject({ group: ["a", "b"] });
  expect(view.getViewState()).not.toHaveProperty("groupLinks");
  view.pick([ab!, bc!]);
  view.setSelection(a!);
  expect(view.getViewState()).not.toHaveProperty("alone");

  // So does ⌘-click on a Link or empty ground, which drops the picked Links and keeps the Nodes.
  view.pick([a!, b!, ab!]);
  renderer.emit("toggle", bc!);
  expect(view.selected()).toEqual([a, b]);
  expect(view.getViewState()).not.toHaveProperty("alone");
  view.pick([r!]);
  renderer.emit("toggle", null);
  expect(view.selected()).toEqual([r]);
  expect(view.getViewState()).not.toHaveProperty("alone");
  view.pick([ab!]);
  renderer.emit("toggle", null);
  expect(view.selected()).toEqual([]);

  // Nothing left of a pick is no pick.
  view.pick([ab!]);
  view.setCollapsed(["r"], true);
  view.pick([a!]);
  expect(view.getViewState()).toEqual({ camera: view.getViewState().camera, collapsed: ["r"], selection: null });
});

test("tells of each change to what is selected, however it was made", async () => {
  const map = await parse("region r {\n  server a\n}\nserver b\na --> b");
  const renderer = fakeRenderer();
  const view = createView({ element: {} as HTMLElement, renderer: renderer as Renderer, theme: {} as Theme, map });
  const [a, b]: ElementRef[] = ["a", "b"].map((id) => ({ kind: "node", id }));
  const ab: ElementRef = { kind: "link", id: map.links[0]!.id };
  const told: (readonly ElementRef[])[] = [];
  const off = view.on("select", (refs) => told.push(refs));
  const news = () => told.splice(0);

  renderer.emit("click", a!);
  renderer.emit("toggle", b!);
  renderer.emit("lasso", ["b"]);
  view.setSelection(ab);
  view.select("a");
  view.setGroup(["a", "b"]);
  view.pick([a!, ab]);
  expect(news()).toEqual([[a], [a, b], [b], [ab], [a], [a, b], [a, ab]]);

  // Only a change is told: not the same things again, lit another way or redrawn.
  view.setMap(map);
  view.pick([ab, a!]);
  view.setRenderer(fakeRenderer() as Renderer);
  expect(news()).toEqual([]);

  // A redraw that hides or removes something selected.
  view.setCollapsed(["r"], true);
  view.setMap(await parse("server c"));
  expect(news()).toEqual([[ab], []]);

  off();
  view.select("c");
  expect(news()).toEqual([]);
});

/** An element that asks for reduced motion or not, and records the pictures laid over it. */
const fadeElement = (reduced: boolean) => {
  const pictures = new Set<object>();
  const timings: unknown[] = [];
  const createElement = () => {
    const picture = {
      src: "",
      alt: "",
      style: {},
      setAttribute() {},
      decode: async () => {},
      animate(_: unknown, timing: unknown) {
        timings.push(timing);
        return {};
      },
      remove: () => void pictures.delete(picture),
    };
    return picture;
  };
  const element = {
    clientWidth: 600,
    clientHeight: 400,
    ownerDocument: { createElement, defaultView: { matchMedia: () => ({ matches: reduced }) } },
    querySelector: () => null,
    insertBefore: (picture: object) => void pictures.add(picture),
  } as unknown as HTMLElement;
  return { element, pictures, timings };
};

const house = (first = "Ground") => `level "${first}" {
  region hall {
    server a
  }
  server b
  layer "Network" {
    a --> b
  }
  layer "Power" {
    b --> a
  }
}
level "Attic" {
  region loft [collapsed] {
    server c
  }
}`;

test("shows one layer of one level at a time, keeping the camera and closed platforms, and stays on it by name", async () => {
  const renderer = fakeRenderer();
  const { element, pictures } = fadeElement(true);
  const map = await parse(house());
  const view = createView({ element, renderer: renderer as Renderer, theme: {} as Theme, map });
  const drawn = () => [...renderer.map!.nodes, ...renderer.map!.links].map(({ id }) => id).join(" ");
  const told: unknown[] = [];
  view.on("show", (shown) => told.push(shown));

  expect(view.levels().map(({ name, layers }) => [name, ...layers.map((l) => l.name)])).toEqual([
    ["Ground", "Network", "Power"],
    ["Attic", undefined],
  ]);
  expect(view.current()).toEqual({ level: 0, layer: 0 });
  // The very object: what `parse` remembers of its layout is kept beside it.
  expect(renderer.map).toBe(map);

  renderer.emit("camera", { panX: 3, panY: -2, zoom: 2, yaw: 90 });
  view.setCollapsed(["hall"], true);
  await view.show(0, 1);
  expect(renderer.map!.links[0]).toMatchObject({ from: "b", to: "hall" });
  await view.show(1);
  expect(drawn()).toBe("loft");
  expect(view.onScreen()).toEqual({ level: 1, layer: 0 });
  view.setCollapsed(["loft"], false);
  await view.show(0);
  expect(drawn()).toBe("hall b a>b");
  await view.show(1);
  expect(drawn()).toBe("loft c");
  expect(view.getViewState()).toMatchObject({ camera: { panX: 3, panY: -2, zoom: 2, yaw: 90 }, collapsed: ["hall"] });
  expect(told).toEqual([
    { level: 0, layer: 1 },
    { level: 1, layer: 0 },
    { level: 0, layer: 0 },
    { level: 1, layer: 0 },
  ]);
  await expect(view.show(1, 1)).rejects.toThrow(RangeError);
  expect(pictures.size).toBe(0);

  // The same names, wherever they are now.
  await view.show(0, 1);
  const added = `level "Cellar" {\n  server d\n}\n${house()}`;
  view.setMap(await parse(added));
  expect(view.current()).toEqual({ level: 1, layer: 1 });
  expect(told.at(-1)).toEqual({ level: 1, layer: 1 });
  expect(renderer.map!.links[0]).toMatchObject({ from: "b", to: "hall" });
  // A name that has gone falls back to the first.
  view.setMap(await parse(house("Basement")));
  expect(view.current()).toEqual({ level: 0, layer: 0 });
  view.setMap(await parse("server solo"));
  expect([view.levels(), drawn()]).toEqual([[], "solo"]);
});

test("fades a picture of the old layer over the new for 200 ms, and only the last of several asked for is drawn", async () => {
  const renderer = fakeRenderer();
  const { element, pictures, timings } = fadeElement(false);
  const map = await parse(house());
  const view = createView({ element, renderer: renderer as Renderer, theme: {} as Theme, map });
  const told: unknown[] = [];
  view.on("show", (shown) => told.push(shown));

  const switches = [view.show(0, 1), view.show(1), view.show(0, 1)];
  expect(view.current()).toEqual({ level: 0, layer: 1 });
  expect(view.onScreen()).toEqual({ level: 0, layer: 0 });
  // The same Map again, as live values redraw it, leaves the switch to carry on.
  view.setMap(map);
  await Promise.all(switches);
  expect(told).toEqual([{ level: 0, layer: 1 }]);
  expect(view.onScreen()).toEqual({ level: 0, layer: 1 });
  expect(timings).toEqual([{ duration: 200, fill: "forwards" }]);
  expect(pictures.size).toBe(1);

  // Another diagram wins over a switch under way, and takes the pictures with it.
  const pending = view.show(1);
  view.setMap(await parse("server solo"));
  await pending;
  expect(renderer.map!.nodes.map(({ id }) => id)).toEqual(["solo"]);
  expect(pictures.size).toBe(0);
});
