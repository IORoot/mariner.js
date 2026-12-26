import type { voxels } from "@mariner/entities-basic";
import type { Brush, Paint } from "@mariner/renderer-three-base/brush";
import { round } from "../../product.ts";

/** What makes the databases a family: an open drum with a pale rim, with its data glowing inside. */
export const drum = (b: Brush, p: Paint, [x, z]: readonly [number, number], radius: number, top: number) => {
  b.cylinder(p.body, [x, (top + 0.5) / 2, z], radius, top - 1.3);
  b.cylinder(p.white, [x, top - 0.45, z], radius + 0.15, 0.7);
  b.cylinder(p.accent, [x, top - 0.08, z], radius * 0.78, 0.1);
  b.move("throb", [x, top - 0.02, z], (data) => data.cylinder(p.light, [x, top - 0.02, z], radius * 0.6, 0.04), {
    period: 3,
  });
};

/** The same in voxels, `across` wide and deep. */
export const drumVoxels = (v: ReturnType<typeof voxels>, left: number, back: number, across: number, top: number) => {
  const [xs, ys] = [[left, left + across - 1] as const, [back, back + across - 1] as const];
  v.paint("b", xs, ys, [1, top], (x, y) => round(x, y, left, back, across, across));
  v.paint("l", xs, ys, top, (x, y) => round(x, y, left, back, across, across));
  v.paint("b", xs, ys, top, (x, y) => round(x, y, left + 1, back + 1, across - 2, across - 2));
};
