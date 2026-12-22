import { awsProduct } from "../../cloud.ts";
import { round } from "../../product.ts";
import { arrow, inset, turned } from "../../shapes.ts";
import { drum } from "./drum.ts";

/** A database that grows: arrows to the four corners from behind it. */
export const awsRds = awsProduct({
  name: "Amazon RDS",
  category: "database",
  height: 10,
  draw(b, p) {
    drum(b, p, [5, 3.6], 2.5, [1, 9], 3);
    b.move("throb", [5, 9.1, 3.6], (lamp) => lamp.cylinder(p.light, [5, 9.15, 3.6], 1.1, 0.3, { glow: true }), {
      period: 2,
    });
    const up = arrow(1.5, 6.25, 3.4, 1.3, 2);
    for (const corner of [0.5, 1.5, 2.5, 3.5]) {
      b.slab(p.body, turned(up, corner, [5, 5.5]), 3.3, 3.9, "z");
      b.slab(p.white, turned(inset(up, 0.32), corner, [5, 5.5]), 3.2, 4, "z");
    }
  },
  voxels(v) {
    v.paint("b", [2, 7], [1, 6], [1, 9], (x, y) => round(x, y, 2, 1, 6, 6));
    v.paint("a", [2, 7], [1, 6], [1, 9], (x, y, z) => z % 3 === 0 && z < 9 && round(x, y, 2, 1, 6, 6));
    for (const [side, beside] of [
      [0, 1],
      [9, 8],
    ] as const)
      for (const [end, before] of [
        [1, 2],
        [9, 8],
      ] as const)
        v.paint("l", side, 3, end).paint("l", beside, 3, end).paint("l", side, 3, before);
  },
});
