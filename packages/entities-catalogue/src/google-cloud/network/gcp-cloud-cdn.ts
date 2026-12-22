import { googleCloudProduct } from "../../cloud.ts";
import { arrow, inset, turned } from "../../shapes.ts";
import { picture } from "../../picture.ts";

const [X, Y] = [5, 5.5];

/** One store in the middle sending copies out to every corner. */
export const gcpCloudCdn = googleCloudProduct({
  name: "Cloud CDN",
  height: 10,
  draw(b, p) {
    for (const quarters of [0.5, 1.5, 2.5, 3.5]) {
      const out = turned(arrow(1, 6.15, 3.5, 1.6, 2), quarters, [X, Y]);
      b.slab(p.body, out, 3.1, 4.3, "z");
      b.slab(p.white, inset(out, 0.36), 3, 4.4, "z");
    }
    b.box(p.body, [X - 1.7, Y - 1.7, 2.8], [X + 1.7, Y + 1.7, 4.6], { bevel: 0.1 });
    b.box(p.white, [X - 1.35, Y - 1.35, 2.7], [X + 1.35, Y + 1.35, 4.7], { bevel: 0 });
    b.move("throb", [X, Y, 4.7], (core) => core.box(p.light, [X - 0.9, Y - 0.9, 4.5], [X + 0.9, Y + 0.9, 5]), {
      period: 1.8,
    });
  },
  voxels(v) {
    picture(v, [1, 4], 2, [
      "bbb...bbb",
      "bbb...bbb",
      "b.bbbbb.b",
      "..baaab..",
      "..balab..",
      "..baaab..",
      "b.bbbbb.b",
      "bbb...bbb",
      "bbb...bbb",
    ]);
  },
});
