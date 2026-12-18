import { expect, test } from "vitest";
import { uncrowded } from "../src/labels.ts";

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
