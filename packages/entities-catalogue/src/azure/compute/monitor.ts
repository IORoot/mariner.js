import type { Brush, Paint } from "@mariner/renderer-three-base/brush";

/** The screen that stands for a virtual machine, its back at `z`. */
export const monitor = (
  b: Brush,
  p: Paint,
  [x0, y0]: readonly [number, number],
  [x1, y1]: readonly [number, number],
  z: number,
) => {
  b.box(p.accent, [x0, y0, z], [x1, y1, z + 0.9], { bevel: 0.12 });
  b.box(p.body, [x0 + 0.3, y0 + 0.3, z + 0.8], [x1 - 0.3, y1 - 0.3, z + 1], { bevel: 0 });
};
