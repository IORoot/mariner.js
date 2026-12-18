import { expect, test } from "vitest";
import { uncrowded } from "../src/labels.ts";

const label = (left: number, top: number, priority = 1, shown = false) => ({ left, top, width: 40, height: 12, priority, shown });

test("of two crowded labels one stays: higher priority, else the one already showing", () => {
  // Apart, touching is fine, overlapping is not.
  expect(uncrowded([label(0, 0), label(40, 0), label(60, 6)])).toEqual([true, true, false]);
  // A node label (1) beats a link label (0), even one already showing.
  expect(uncrowded([label(0, 0, 0, true), label(10, 0, 1)])).toEqual([false, true]);
  // Between equals the showing one holds its place, so labels don't flicker during a spin.
  expect(uncrowded([label(0, 0), label(10, 0, 1, true)])).toEqual([false, true]);
  // A hidden label hides nothing.
  expect(uncrowded([label(0, 0), label(30, 0), label(60, 0)])).toEqual([true, false, true]);
});
