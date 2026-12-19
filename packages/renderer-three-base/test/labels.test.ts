import { expect, test } from "vitest";
import { DOWN_COLOUR } from "@mariner/core";
import { nodeParts, nodeText, platformSpots, STALE_COLOUR, statusDot, uncrowded, UP_COLOUR } from "../src/labels.ts";

test("an Object's up value is a green or red dot, and the other metrics are its text", () => {
  expect(statusDot({ up: { value: true } })).toBe(UP_COLOUR);
  expect(statusDot({ up: { value: false } })).toBe(DOWN_COLOUR);
  expect(statusDot({ up: { value: false } }, true)).toBe(STALE_COLOUR);
  expect(statusDot({ cpu: { value: 42, unit: "%" } })).toBeUndefined();
  expect(nodeText({ id: "web01", live: { up: { value: true }, cpu: { value: 42, unit: "%" } } })).toBe("web01 · cpu 42 %");
  expect(nodeText({ id: "web01", live: { ver: { value: "1.2.3" }, ok: { value: false } } })).toBe("web01 · ver 1.2.3 · ok false");
  expect(nodeParts({ id: "web01", live: { cpu: { value: 42, unit: "%", colour: UP_COLOUR } } })).toEqual([
    { text: "web01" },
    { text: "cpu 42 %", colour: UP_COLOUR },
  ]);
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
  const diamond = [{ x: 100, y: 0 }, { x: 180, y: 40 }, { x: 60, y: 100 }, { x: -20, y: 60 }];
  const size = { width: 40, height: 16 };
  const centres = (corners: typeof diamond) =>
    platformSpots(corners, size).map(({ left, top }) => [left + 20, top + 8]);
  // The middle of the wider of the two near edges, then of the other, then under the front corner.
  expect(centres(diamond)).toEqual([[120, 70], [20, 80], [60, 108]]);
  expect(centres([...diamond.slice(2), ...diamond.slice(0, 2)])).toEqual(centres(diamond));
});
