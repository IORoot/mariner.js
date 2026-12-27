import { expect, test, vi } from "vitest";
import {
  linkColours,
  type MarinerMap,
  navy,
  parse,
  pico8,
  recolourRenderer,
  registerRenderer,
  render,
} from "../src/index.ts";

// The Levels panel needs a real DOM: `pnpm drive smoke` checks it.
vi.mock("../../core/src/panel.ts", () => ({ createPanel: () => ({ draw() {}, dispose() {} }) }));

/** Just enough DOM to see what `render` puts in the element; tests run in Node. */
interface FakeNode {
  style: object;
  textContent: string;
  children: FakeNode[];
  dataset: Record<string, string>;
  setAttribute(): void;
  replaceChildren(...next: FakeNode[]): void;
  remove(): void;
  append(...added: FakeNode[]): void;
}

const createElement = (): FakeNode => ({
  style: {},
  textContent: "",
  children: [],
  dataset: {},
  setAttribute() {},
  replaceChildren(...next) {
    this.children = next;
  },
  remove() {},
  append(...added) {
    this.children.push(...added);
  },
});

const fakeElement = () => {
  const element = Object.assign(createElement(), {
    ownerDocument: { createElement },
    querySelector: () => null,
  });
  return element;
};

test("shows an error box for bad text instead of throwing", async () => {
  const element = fakeElement();

  await expect(render("server", element as unknown as HTMLElement)).resolves.toBeUndefined();

  expect(element.children).toHaveLength(1);
  expect(element.children[0]!.children.map((child) => child.textContent)).toEqual([
    "Diagram error",
    '1:7: Expected an id after "server"',
  ]);

  // The header picks the renderer.
  await render("%%{ renderer: nope }%%\nserver a", element as unknown as HTMLElement);
  expect(element.children[0]!.children[1]!.textContent).toBe('Unknown renderer "nope"');
});

test("a link's colours are those its renderer draws it in", async () => {
  const map = await parse(`server a
server b
a --> b
a --> b [color: red]
a --> b [color: #12345680]`);
  const colours = (renderer: string) => map.links.map((link) => linkColours(map, link, { renderer }).line);

  expect(linkColours(map, map.links[0]!, { renderer: "iso-lowpoly" }).background).toBe(navy.background);
  const [plain, red, faint] = colours("iso-lowpoly");
  expect(plain).toBe(navy.palette[navy.roles.link!]);
  expect(red).toBe(navy.palette.red);
  expect(faint).toBe("#12345680");
  // A palette-bound renderer draws the nearest of its own.
  expect(Object.values(pico8.palette)).toContain(colours("iso-pixel")[2]!.slice(0, 7));
});

test("recolours a built-in renderer, which goes on treating written colours as it did", async () => {
  recolourRenderer("iso-pixel", { name: "brand", background: "#010203", palette: { mine: "#123456" } });
  const map = await parse("server a\na --> a [color: #123457]\na --> a [color: red]");
  const colours = (renderer: string) => map.links.map((link) => linkColours(map, link, { renderer }));

  // The nearest of the palette, so what was added counts; the rest is as it was.
  expect(colours("brand")).toEqual([
    { line: "#123456", background: "#010203" },
    { line: pico8.palette.red, background: "#010203" },
  ]);
  expect(colours("iso-pixel")[0]!.background).toBe(pico8.background);
  expect(() => recolourRenderer("nope", { name: "nope" })).toThrow('Unknown renderer "nope"');
});

/** What the "none" renderer was last given to draw. */
let drawn: MarinerMap | undefined;

/** A renderer that draws nothing, as Node has no WebGL. */
registerRenderer("none", () => ({
  mount() {},
  update(map) {
    drawn = map;
  },
  setEditable() {},
  locate: () => undefined,
  project: () => undefined,
  setSelection() {},
  getCamera: () => ({ panX: 0, panY: 0, zoom: 1, yaw: 0 }),
  setCamera() {},
  exportPng: async () => new Blob(),
  on: () => () => {},
  dispose() {},
}));

test("draws a Map as it is, without laying it out again", async () => {
  const element = fakeElement();
  const host = element as unknown as HTMLElement;
  const parsed = await parse("%%{ renderer: none }%%\nserver a");
  // Where no layout of that Source would put it.
  const map = { ...parsed, nodes: [{ ...parsed.nodes[0]!, position: { x: 70, y: 90, z: 0 } }] };

  const view = (await render(map, host))!;

  // The very object: what `parse` remembers of a layout is kept beside it.
  expect(drawn).toBe(map);
  view.dispose();

  // What goes wrong is shown as it is for Source.
  await expect(render(map, host, { renderer: "nope" })).resolves.toBeUndefined();
  expect(element.children[0]!.children[1]!.textContent).toBe('Unknown renderer "nope"');
});

test("tells the host every metric of an id, and when one arrives, goes stale or is removed", async () => {
  const element = fakeElement() as unknown as HTMLElement;
  const view = (await render("server a", element, { renderer: "none", staleAfter: 1000 }))!;
  vi.useFakeTimers();
  let told = 0;
  const off = view.on("live", () => told++);

  view.update({ a: { cpu: { value: 95, unit: "%" }, up: true, host: "db1" } });

  // Hidden ones too, in the colour the diagram would draw them.
  expect(told).toBe(1);
  expect(view.metrics("a")).toMatchObject([
    { name: "cpu", value: 95, unit: "%", colour: "#e03131", shown: false, stale: false },
    { name: "up", value: true, colour: "#2f9e44", shown: true, stale: false },
    { name: "host", value: "db1", shown: false, stale: false },
  ]);
  expect(view.metrics("a")[2]).not.toHaveProperty("colour");

  // A reading sent again is checked again, but only a changed value counts as updated.
  const [checked, updated] = [view.metrics("a")[0]!.at, view.metrics("a")[0]!.changedAt];
  vi.advanceTimersByTime(500);
  view.update({ a: { cpu: { value: 95, unit: "%" } } });
  expect(view.metrics("a")[0]).toMatchObject({ at: checked + 500, changedAt: updated });
  view.update({ a: { cpu: { value: 96, unit: "%" } } });
  expect(view.metrics("a")[0]).toMatchObject({ at: checked + 500, changedAt: checked + 500 });

  // `up` and `host` were not sent again, so they go stale before `cpu` does: two events.
  vi.advanceTimersByTime(1001);
  expect(told).toBe(5);
  expect(view.metrics("a").map(({ colour, stale }) => [colour, stale])).toEqual(Array(3).fill(["#868e96", true]));

  view.removeMetric("a", "cpu");
  expect(told).toBe(6);
  view.update({ nobody: { cpu: 1 } });
  view.removeMetric("nobody", "cpu");
  expect(told).toBe(6);
  view.setThresholds("a", "up", []);
  expect(told).toBe(7);

  off();
  view.update({ a: { cpu: 1 } });
  expect(told).toBe(7);
  view.dispose();
  vi.useRealTimers();
});

test("keeps the values of what is on a level or layer not on screen, and draws them with their true age", async () => {
  const element = fakeElement();
  // Reduced motion, so a switch is immediate.
  Object.assign(element.ownerDocument, { defaultView: { matchMedia: () => ({ matches: true }) } });
  const source = `level "Ground" {
  server a
  server b
  layer "Network" {
    a --> b
  }
  layer "Power" {
    b --> a
  }
}
level "Attic" {
  server c
}`;
  const host = element as unknown as HTMLElement;
  const view = (await render(source, host, { renderer: "none", staleAfter: 1000 }))!;
  vi.useFakeTimers();
  const live = () => [...drawn!.nodes, ...drawn!.links].flatMap(({ id, live }) => (live ? [[id, live.up]] : []));

  const reply = view.update({ c: { up: true }, "b>a": { up: true }, nobody: { up: true } });
  expect(reply.rejected).toEqual([{ id: "nobody", reason: "unknown id" }]);
  expect(live()).toEqual([]);
  vi.advanceTimersByTime(1500);
  await view.show(1);
  expect(live()).toEqual([["c", expect.objectContaining({ value: true, stale: true })]]);
  await view.show(0, 1);
  expect(live()).toEqual([["b>a", expect.objectContaining({ value: true, stale: true })]]);

  // Removing works from anywhere too.
  expect(view.removeMetric("c", "up").rejected).toEqual([]);
  expect(view.metrics("c")).toEqual([]);
  expect(view.removeMetric("nobody", "up").rejected).toHaveLength(1);
  await view.show(1);
  expect(live()).toEqual([]);

  view.dispose();
  vi.useRealTimers();
});
