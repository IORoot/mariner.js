// @vitest-environment happy-dom
import { expect, test, vi } from "vitest";
import { DOWN_COLOUR, type MapNode, type MarinerMap, registerEntities, STALE_COLOUR, type Theme } from "@mariner/core";
import { Object3D } from "three";
import { richText, scopedCss } from "../src/rich-text.ts";
import { topLabelLines, wrapLines } from "../src/words.ts";
import {
  calloutSpots,
  createLabelOverlay,
  topLabelEdge,
  leaderOf,
  platformSpots,
  raisedLabel,
  statusDot,
  uncrowded,
  UP_COLOUR,
} from "../src/labels.ts";

test("an Object's up value is a green or red dot", () => {
  expect(statusDot({ up: { value: true } })).toBe(UP_COLOUR);
  expect(statusDot({ up: { value: false } })).toBe(DOWN_COLOUR);
  expect(statusDot({ up: { value: false } }, true)).toBe(STALE_COLOUR);
  expect(statusDot({ cpu: { value: 42, unit: "%" } })).toBeUndefined();
});

test("a callout's dotted line runs from its object to the near edge of its box, or none where the box covers it", () => {
  const box = { left: 10, top: 0, width: 40, height: 20 };
  expect(leaderOf({ x: 30, y: 50 }, box)).toEqual({ left: 20, top: 20, height: 30 });
  expect(leaderOf({ x: 30, y: 5 }, { ...box, top: 40 })).toEqual({ left: 20, top: -35, height: 35 });
  expect(leaderOf({ x: 30, y: 10 }, box)).toEqual({ left: 20, top: 0, height: 0 });
});

test("callouts that would overlap stack higher instead of hiding", () => {
  const spots = calloutSpots({ x: 50, y: 200 }, { width: 40, height: 20 }, 24);
  const candidate = { spots, priority: 1, last: undefined };
  expect(uncrowded([candidate, candidate])).toEqual([0, 1]);
  expect(spots[1]!.top).toBeLessThan(spots[0]!.top - 20);
});

test("an Object's metrics go under its label, as written rather than as Markdown or HTML", () => {
  Object.defineProperty(document, "fonts", {
    value: { addEventListener() {}, removeEventListener() {} },
    configurable: true,
  });
  // Text is its own label, so it has no other here.
  registerEntities({ types: { text: { size: { width: 1, depth: 1, height: 1 }, colourRoles: [], words: "Text" } } });
  const overlay = createLabelOverlay(document, () => {});
  const node = { id: "web01", type: "server", position: { x: 0, y: 0, z: 0 }, size: { width: 1, depth: 1, height: 1 } };
  const live = { cpu: { value: 95, unit: "%", colour: DOWN_COLOUR }, ver: { value: "**2**_1_ <b>x</b>" } };
  const map: MarinerMap = {
    version: 1,
    nodes: [
      { ...node, id: "note", type: "text" },
      { ...node, label: "**Web** server", live },
    ],
    links: [],
  };

  const theme = { palette: {}, text: "#000", textBackground: "#fff" } as unknown as Theme;
  overlay.update(map, new Object3D(), theme);

  expect(overlay.element.querySelectorAll('[data-mariner="label"]')).toHaveLength(1);
  const label = overlay.element.querySelector('[data-mariner="label"]')!;
  // The label's own Markdown is read (its asterisks go); a value's is not. happy-dom drops the tags themselves.
  const under = label.querySelector('[data-mariner="values"]')!.textContent!;
  for (const part of ["cpu", "95 %", "ver", "**2**_1_ <b>x</b>"]) expect(under).toContain(part);
  expect(label.textContent).toBe(`Web server${under}`);

  // A flat shape has its words on it, so only its values float, unless its style or the diagram's says otherwise or it has no room for one.
  const words = { x: 0, y: 0, width: 1, depth: 1, height: 1 };
  const size = { width: 1, depth: 1, height: 1 };
  registerEntities({
    types: {
      sheet: { size, colourRoles: [], flat: () => ({ parts: [], words }) },
      dot: { size, colourRoles: [], flat: () => ({ parts: [] }) },
    },
  });
  const sheet = { ...node, type: "sheet", label: "**Sheet**" };
  const nodes: MapNode[] = [
    { ...sheet, id: "a" },
    { ...sheet, id: "b", look: { style: "standard" as const } },
    { ...sheet, id: "c", live: { cpu: { value: 7 } } },
    { ...sheet, id: "d", type: "dot" },
  ];
  overlay.update({ ...map, nodes }, new Object3D(), theme);
  const floating = [...overlay.element.querySelectorAll('[data-mariner="label"]')].map((one) => one.textContent!);
  expect(floating.map((text) => [text.includes("Sheet"), text.includes("7")])).toEqual([
    [true, false],
    [false, true],
    [true, false],
  ]);
  // The diagram's own style, but for a shape that says otherwise.
  nodes[1] = { ...sheet, id: "b", look: { style: "on-shape" as const } };
  overlay.update({ ...map, header: { look: { style: "callout" } }, nodes }, new Object3D(), theme);
  expect(overlay.element.querySelectorAll('[data-mariner="label"]')).toHaveLength(3);
  overlay.dispose();
  vi.unstubAllGlobals();
});

test("one line of flat text can be a heading, where a Label's is only what it says", () => {
  // Closed as well as opened with a mark, as happy-dom loses the text before a tag.
  const read = (block?: boolean) => richText(document, "# **Big** title #", false, block).textContent;
  expect(read(true)).toContain("title");
  expect(read(true)).not.toContain("#");
  expect(read()).toContain("title #");
});

test("the label brought to the front is the one under the pointer, else what is hovered, else what is selected", () => {
  const [web, cable] = [{ kind: "node", id: "a" } as const, { kind: "link", id: "a" } as const];
  // The third names nothing.
  const refs = [web, cable, undefined];
  expect(raisedLabel(refs, 2, web, cable)).toBe(2);
  expect(raisedLabel(refs, undefined, web, cable)).toBe(0);
  expect(raisedLabel(refs, undefined, null, cable)).toBe(1);
  // Something hovered with no label leaves the selected one up.
  expect(raisedLabel(refs, undefined, { kind: "node", id: "note" }, cable)).toBe(1);
  expect(raisedLabel(refs, undefined, null, null)).toBeUndefined();
});

const at = (left: number, top: number) => ({ left, top, width: 40, height: 12 });
const label = (left: number, top: number, priority = 1, last?: number) => ({ spots: [at(left, top)], priority, last });

// What the sanitiser removes is DOMPurify's work, which happy-dom misleads; this is what is added to it.
test("a label's `<style>` keeps layout but not positioning, and stays inside its own label", () => {
  const css = scopedCss(
    document,
    "td { width: 40px; position: absolute; margin-left: -90px; background: url(x) } & + * { color: red }",
    "mine",
  );
  expect(css).toBe('[data-mariner-scope="mine"]{td{width:40px;background-color:initial;}}');
});

test("of two crowded labels one stays: higher priority, else the one already showing", () => {
  // Apart, touching is fine, overlapping is not.
  expect(uncrowded([label(0, 0), label(40, 0), label(60, 6)])).toEqual([0, 0, undefined]);
  // A node label (1) beats a link label (0), even one already showing.
  expect(uncrowded([label(0, 0, 0, 0), label(10, 0, 1)])).toEqual([undefined, 0]);
  // Between equals the showing one holds its place, so labels don't flicker during a spin.
  expect(uncrowded([label(0, 0), label(10, 0, 1, 0)])).toEqual([undefined, 0]);
  // A hidden label hides nothing.
  expect(uncrowded([label(0, 0), label(30, 0), label(60, 0)])).toEqual([0, undefined, 0]);
});

test("a label with other spots moves to a free one, and stays there", () => {
  const link = { spots: [at(10, 0), at(10, 12)], priority: 0 };
  expect(uncrowded([label(0, 0), { ...link, last: undefined }])).toEqual([0, 1]);
  expect(uncrowded([{ ...link, last: 1 }])).toEqual([1]);
});

test("a platform's label goes on the edge facing the viewer, whichever way it is spun", () => {
  // Top corners on screen, in order round the platform: back, right, front, left.
  const diamond = [
    { x: 100, y: 0 },
    { x: 180, y: 40 },
    { x: 60, y: 100 },
    { x: -20, y: 60 },
  ];
  const size = { width: 40, height: 16 };
  const centres = (corners: typeof diamond) =>
    platformSpots(corners, size).map(({ left, top }) => [left + 20, top + 8]);
  // The middle of the wider of the two near edges, then of the other, then under the front corner.
  expect(centres(diamond)).toEqual([
    [120, 70],
    [20, 80],
    [60, 108],
  ]);
  expect(centres([...diamond.slice(2), ...diamond.slice(0, 2)])).toEqual(centres(diamond));
});

test("a platform's top label runs from the bottom corner up to the right corner, whichever way it is spun", () => {
  // A face's corners on screen, in order round it, at the Iso view's four rotations.
  const diamond = [
    { x: 100, y: 0 },
    { x: 180, y: 40 },
    { x: 60, y: 100 },
    { x: -20, y: 60 },
  ];
  for (let turns = 0; turns < 4; turns++) {
    const corners = [...diamond.slice(turns), ...diamond.slice(0, turns)];
    const { from, to } = topLabelEdge(corners);
    // It ends, so is right-aligned, at the right corner.
    expect([corners[from], corners[to]]).toEqual([diamond[2], diamond[1]]);
  }
  // Seen from above the two bottom corners are level: along the bottom, to the right.
  const square = [
    { x: 0, y: 0 },
    { x: 90, y: 0 },
    { x: 90, y: 50 },
    { x: 0, y: 50.4 },
  ];
  for (let turns = 0; turns < 4; turns++) {
    const corners = [...square.slice(turns), ...square.slice(0, turns)];
    const { from, to } = topLabelEdge(corners);
    expect([corners[from], corners[to]]).toEqual([square[3], square[2]]);
  }
});

test("a top label’s long name wraps between words, inside one only when it must, and is cut off past its lines", () => {
  // A letter is one wide.
  const wrap = (text: string, most = 9) => wrapLines(text, 6, most, (line) => line.length);
  expect(wrap("web and db\nedge")).toEqual(["web", "and db", "edge"]);
  expect(wrap("an internationally")).toEqual(["an", "intern", "ationa", "lly"]);
  expect(wrap("web and db edge", 2)).toEqual(["web", "and d…"]);
  expect(wrap("web", 0)).toEqual([]);

  // On a face, letters 8 px wide: shallow and narrow ones still end in an ellipsis, and nothing overhangs.
  const on = (along: number, across: number) => topLabelLines("database", along, across, (line) => line.length * 8);
  expect(on(20, 8)).toEqual(["database"]);
  expect(on(7, 3)).toEqual(["dat…"]);
  expect(on(2, 3)).toEqual(["…"]);
  expect([on(0.5, 8), on(20, 2)]).toEqual([[], []]);
  // Taller letters need a deeper face: 5 Units of them don't go on one 3 deep.
  expect(topLabelLines("db", 20, 3, (line) => line.length * 8, 5)).toEqual([]);
});
