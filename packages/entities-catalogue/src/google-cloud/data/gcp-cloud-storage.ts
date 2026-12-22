import { googleCloudProduct } from "../../cloud.ts";
import { rounded } from "../../product.ts";
import { picture } from "../../picture.ts";

/** Two long drawers of objects, one on the other, each with its label and lamp. */
export const gcpCloudStorage = googleCloudProduct({
  name: "Cloud Storage",
  height: 8,
  draw(b, p) {
    b.box(p.white, [1.7, 1.2, 1.9], [8.3, 7.6, 4.9], { bevel: 0 });
    for (const [i, y] of [1, 4.85].entries()) {
      b.slab(p.body, rounded([0.6, y], [9.4, y + 3.1], 0.7, 3), 1.5, 5.4, "z");
      b.box(p.white, [1.6, y + 1.1, 5.3], [5.9, y + 2, 5.55], { bevel: 0 });
      b.move(
        "blink",
        [7.7, y + 1.55, 5.5],
        (lamp) => lamp.cylinder(p.light, [7.7, y + 1.55, 5.45], 0.75, 0.3, { axis: "z", glow: true }),
        { period: 1.6 + i * 0.7 },
      );
    }
  },
  voxels(v) {
    picture(v, [0, 5], 4, [
      "bbbbbbbbbb",
      "baaaabbllb",
      "bbbbbbbbbb",
      ".aaaaaaaa.",
      "bbbbbbbbbb",
      "baaaabbllb",
      "bbbbbbbbbb",
    ]);
  },
});
