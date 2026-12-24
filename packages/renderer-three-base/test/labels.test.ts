// @vitest-environment happy-dom
import { expect, test, vi } from "vitest";
import { DOWN_COLOUR, type MarinerMap, registerEntities, STALE_COLOUR, type Theme } from "@mariner/core";
import { Object3D } from "three";
import { richText } from "../src/rich-text.ts";
import { createLabelOverlay, platformSpots, statusDot, uncrowded, UP_COLOUR } from "../src/labels.ts";

test("an Object's up value is a green or red dot", () => {
  expect(statusDot({ up: { value: true } })).toBe(UP_COLOUR);
  expect(statusDot({ up: { value: false } })).toBe(DOWN_COLOUR);
  expect(statusDot({ up: { value: false } }, true)).toBe(STALE_COLOUR);
  expect(statusDot({ cpu: { value: 42, unit: "%" } })).toBeUndefined();
});

test("an Object's metrics go under its label in their own colours, as written rather than as Markdown", () => {
  vi.stubGlobal(
    "FontFace",
    class {
      load = () => Promise.resolve();
    },
  );
  Object.defineProperty(document, "fonts", {
    value: { add() {}, delete() {}, addEventListener() {}, removeEventListener() {} },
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

  overlay.update(map, new Object3D(), { palette: {}, text: "#000", textBackground: "#fff" } as unknown as Theme);

  expect(overlay.element.querySelectorAll('[data-mariner="label"]')).toHaveLength(1);
  const label = overlay.element.querySelector('[data-mariner="label"]')!;
  // The label's own Markdown is read (its asterisks go); a value's is not. happy-dom drops the tags themselves.
  const under = label.querySelector('[data-mariner="values"]')!;
  expect(under.textContent).toBe("cpu 95 % · ver **2**_1_ <b>x</b>");
  expect(label.textContent).toBe(`Web server${under.textContent}`);
  expect([...under.querySelectorAll("span")].map((span) => span.style.color)).toEqual([DOWN_COLOUR, ""]);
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

const at = (left: number, top: number) => ({ left, top, width: 40, height: 12 });
const label = (left: number, top: number, priority = 1, last?: number) => ({ spots: [at(left, top)], priority, last });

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
