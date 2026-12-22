import { googleCloudProduct } from "../../cloud.ts";
import { picture } from "../../picture.ts";

/** A processor standing on its pins, its core at work. */
export const gcpComputeEngine = googleCloudProduct({
  name: "Compute Engine",
  height: 10,
  draw(b, p) {
    for (const at of [-2, 0, 2]) {
      b.box(p.body, [5 + at - 0.4, 1, 3.2], [5 + at + 0.4, 10, 4.2], { bevel: 0 });
      b.box(p.body, [0.5, 5.5 + at - 0.4, 3.2], [9.5, 5.5 + at + 0.4, 4.2], { bevel: 0 });
    }
    b.box(p.body, [1.6, 2.1, 2.5], [8.4, 8.9, 4.9], { bevel: 0.15 });
    b.box(p.white, [2.5, 3, 2.4], [7.5, 8, 5], { bevel: 0 });
    b.box(p.body, [3.3, 3.8, 2.3], [6.7, 7.2, 5.1], { bevel: 0 });
    b.move("throb", [5, 5.5, 5.2], (core) => core.box(p.light, [4.1, 4.6, 5], [5.9, 6.4, 5.4], { glow: true }), {
      period: 1.6,
    });
  },
  voxels(v) {
    picture(v, [1, 4], 2, [
      "..b.b.b..",
      ".bbbbbbb.",
      "bbaaaaabb",
      ".balllab.",
      "bballlabb",
      ".balllab.",
      "bbaaaaabb",
      ".bbbbbbb.",
      "..b.b.b..",
    ]);
  },
});
