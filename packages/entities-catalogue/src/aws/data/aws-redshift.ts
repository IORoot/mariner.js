import { awsProduct } from "../../cloud.ts";
import { drum } from "./drum.ts";

/** A warehouse kept in columns: three slim databases, the middle one tallest. */
export const awsRedshift = awsProduct({
  name: "Amazon Redshift",
  category: "database",
  height: 10,
  draw(b, p) {
    drum(b, p, [2, 3.6], 1.45, [1, 6.2], 2);
    drum(b, p, [5, 3.6], 1.45, [1, 9.8], 3);
    drum(b, p, [8, 3.6], 1.45, [1, 6.2], 2);
    b.move("throb", [5, 9.8, 3.6], (lamp) => lamp.cylinder(p.light, [5, 9.85, 3.6], 0.8, 0.3, { glow: true }), {
      period: 1.8,
    });
  },
  voxels(v) {
    // Square and apart: rounder ones run into each other.
    for (const [left, right, top] of [
      [0, 1, 6],
      [3, 6, 9],
      [8, 9, 6],
    ] as const) {
      v.paint("b", [left, right], [2, 4], [1, top]);
      v.paint("a", [left, right], [2, 4], [1, top], (_, __, z) => z % 3 === 0 && z < top);
    }
    v.paint("l", [4, 5], 3, 9);
  },
});
