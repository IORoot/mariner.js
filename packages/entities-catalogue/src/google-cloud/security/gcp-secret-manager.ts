import { googleCloudProduct } from "../../cloud.ts";
import { rounded } from "../../product.ts";
import { arc } from "../../shapes.ts";
import { picture } from "../../picture.ts";

/** A padlock with a secret typed on it, hidden behind dots. */
export const gcpSecretManager = googleCloudProduct({
  name: "Secret Manager",
  height: 10,
  draw(b, p) {
    const shackle: [number, number][] = [
      [7.6, 5.5],
      ...arc(5, 7.3, 2.6, 0, 180),
      [2.4, 5.5],
      [3.25, 5.5],
      ...arc(5, 7.3, 1.75, 180, 0),
      [6.75, 5.5],
    ];
    b.slab(p.body, shackle, 3.1, 4.1, "z");
    b.slab(p.body, rounded([1.4, 1], [8.6, 5.8], 0.8, 3), 2.2, 5, "z");
    b.slab(p.white, rounded([1.9, 2], [8.1, 4.8], 0.6, 3), 4.9, 5.15, "z");
    b.slab(p.body, rounded([2.25, 2.35], [7.75, 4.45], 0.4, 3), 5, 5.25, "z");
    for (const [i, x] of [3.3, 5, 6.7].entries())
      b.move(
        "blink",
        [x, 3.4, 5.3],
        (dot) => dot.cylinder(p.light, [x, 3.4, 5.3], 0.62, 0.3, { axis: "z", glow: true }),
        {
          period: 1.6 + i * 0.4,
        },
      );
  },
  voxels(v) {
    picture(v, [1, 3], 1, ["...bbb...", "..b...b..", "..b...b..", "..b...b.."], 6);
    picture(v, [1, 5], 4, ["bbbbbbbbb", "baaaaaaab", "balalalab", "baaaaaaab", "bbbbbbbbb"]);
  },
});
