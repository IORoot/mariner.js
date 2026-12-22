import type { Brush, Paint } from "@mariner/renderer-three-base/brush";
import { awsProduct } from "../../cloud.ts";

/** An envelope on its edge, its flap to the right. */
const envelope = (b: Brush, p: Paint, edge: string, x: number) => {
  b.box(edge, [x, 1.1, 1.1], [x + 0.9, 7.1, 6.9], { bevel: 0.05 });
  b.box(p.white, [x + 0.1, 1.5, 1.5], [x + 1, 6.7, 6.5], { bevel: 0 });
  for (const z of [1.5, 6.5]) b.beam(p.body, [x + 0.95, 6.6, z], [x + 0.95, 3.7, 4], 0.45);
};

/** Messages waiting in line, the first of them on its way. */
export const awsSqs = awsProduct({
  name: "Amazon Simple Queue Service",
  category: "integration",
  height: 8,
  draw(b, p) {
    for (const x of [0.4, 2.8, 5.2]) envelope(b, p, p.body, x);
    b.move("slide", [8, 4, 4], (next) => envelope(next, p, p.light, 7.6), { period: 2.4, by: [1.3, 0, 0] });
  },
  voxels(v) {
    for (const x of [1, 4]) v.paint("b", x, [1, 6], [1, 6]);
    v.paint("l", 7, [1, 6], [1, 6]);
    v.paint("a", 7, [1, 6], [1, 6], (_, y, z) => z === Math.round(3 + Math.abs(y - 3.5)));
  },
});
