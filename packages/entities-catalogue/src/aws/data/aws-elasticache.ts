import { awsProduct } from "../../cloud.ts";
import { drum, drumSkin } from "./drum.ts";

/** Two sticks of memory standing in a database: it is kept in RAM. */
export const awsElasticache = awsProduct({
  name: "Amazon ElastiCache",
  category: "database",
  height: 9,
  draw(b, p) {
    drum(b, p, [5, 3.6], 3.4, [1, 3.4], 1);
    for (const z of [2, 4.9]) {
      // A row of contacts with the notch in it, and the board above.
      b.box(p.light, [1, 3.5, z], [3.9, 4.5, z + 0.5], { bevel: 0 });
      b.box(p.light, [4.6, 3.5, z], [9, 4.5, z + 0.5], { bevel: 0 });
      b.box(p.body, [0.5, 4.3, z - 0.1], [9.5, 8.9, z + 0.6], { bevel: 0 });
      // Dark chips on a white label: on the board alone they are lost in duotone.
      b.box(p.white, [0.8, 4.9, z - 0.2], [9.2, 8.3, z + 0.7], { bevel: 0 });
      for (const x of [1.1, 3.2, 5.3, 7.4]) b.box(p.accent, [x, 5.2, z - 0.3], [x + 1.5, 8, z + 0.8], { bevel: 0 });
    }
    b.move("blink", [8.8, 8.6, 5.6], (lamp) => lamp.box(p.light, [8.3, 8.35, 5.4], [9.3, 8.85, 5.7], { glow: true }), {
      period: 1.2,
    });
  },
  voxels(v) {
    drumSkin(v, 2);
    for (const y of [1, 4]) {
      v.paint("l", [0, 9], y, 3, (x) => x !== 4).paint("b", [0, 9], y, [4, 8]);
      v.paint("a", [1, 8], y, [5, 7], (x) => x % 3 !== 0);
    }
  },
});
