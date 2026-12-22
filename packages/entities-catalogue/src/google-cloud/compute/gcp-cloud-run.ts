import { googleCloudProduct } from "../../cloud.ts";
import { chevron } from "../../shapes.ts";

/** The two chevrons of "run", a spark of work passing into them. */
export const gcpCloudRun = googleCloudProduct({
  name: "Cloud Run",
  height: 8,
  draw(b, p) {
    for (const tip of [5.8, 9.4]) {
      b.slab(p.body, chevron(tip, 1, 8, 3, 2), 2.8, 4.8, "z");
      b.slab(p.white, chevron(tip - 0.5, 1.45, 7.55, 2.6, 1), 2.7, 4.9, "z");
    }
    b.move("slide", [1.6, 4.5, 4.6], (spark) => spark.ball(p.light, [1.6, 4.5, 4.6], 0.8, { glow: true }), {
      period: 1.8,
      by: [1.3, 0, 0],
    });
  },
  voxels(v) {
    // Free-standing they would be all steps, so they are set into a block.
    v.paint("b", [1, 8], [3, 4], [1, 7]);
    for (const tip of [4, 8])
      v.paint("a", [1, 8], [3, 4], [2, 6], (x, _, z) => [0, 1].includes(tip - Math.abs(z - 4) - x));
    v.paint("l", 1, [3, 4], 4);
  },
});
