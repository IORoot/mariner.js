import { expect, test } from "vitest";
import { gridDots, gridLines, type GridFrame, MAX_LINES } from "../src/grid.ts";

const frame = (reach: number): GridFrame => ({ pxPerUnit: 8, centre: { x: 0, z: 0 }, reach });

test("a line grid runs along the map's axes, on multiples of its spacing", () => {
  const segments = gridLines({ kind: "line", size: 2, unit: "units", colour: "#fff" }, frame(5));
  expect(segments.length).toBeGreaterThan(0);
  for (let i = 0; i < segments.length; i += 4) {
    const [x1, z1, x2, z2] = segments.slice(i, i + 4) as [number, number, number, number];
    // Each line is either along x (z constant) or along z (x constant), on a multiple of 2.
    const alongX = z1 === z2 && x1 !== x2;
    const alongZ = x1 === x2 && z1 !== z2;
    expect(alongX || alongZ).toBe(true);
    const fixed = alongX ? z1 : x1;
    expect(Math.abs(fixed / 2 - Math.round(fixed / 2))).toBeLessThan(1e-9);
  }
});

test("a grid finer than the view can show is drawn coarser, not without limit", () => {
  const segments = gridLines({ kind: "line", size: 0.001, unit: "units", colour: "#fff" }, frame(100));
  // Two families, each at most one line per spacing step across the reach.
  expect(segments.length / 4).toBeLessThanOrEqual(2 * (MAX_LINES + 1));
  const dots = gridDots({ kind: "dot", size: 0.001, unit: "units", colour: "#fff" }, frame(100));
  expect(dots.length / 2).toBeLessThanOrEqual((MAX_LINES + 1) ** 2);
});
