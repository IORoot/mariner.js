import { googleCloudProduct } from "../../cloud.ts";
import { rounded } from "../../product.ts";
import { arrow, frame, inset, turned } from "../../shapes.ts";

/** An arrow going out through a gate, another colour once it is past: its address has changed. */
export const gcpCloudNat = googleCloudProduct({
  name: "Cloud NAT",
  height: 9,
  draw(b, p) {
    const gate = (by: number) =>
      frame(
        rounded([0.7 + by, 1 + by], [6.7 - by, 8.9 - by], 1.2 - by, 3),
        rounded([2 - by, 2.5 - by], [5.4 + by, 7.4 + by], 0.7, 3),
      );
    b.slab(p.body, gate(0), 2, 4, "x");
    b.slab(p.white, gate(0.35), 1.9, 4.1, "x");
    b.box(p.white, [0.2, 4.1, 3], [3, 5.8, 4.4], { bevel: 0 });
    const out = turned(arrow(-6.3, 0, 4.4, 1.7, 2.7), 3, [9.3, 4.95]);
    b.move(
      "slide",
      [6, 4.95, 3.7],
      (part) => {
        part.slab(p.body, out, 3, 4.4, "z");
        part.slab(p.light, inset(out, 0.35), 2.9, 4.5, "z");
      },
      { period: 1.8, by: [0.6, 0, 0] },
    );
  },
  voxels(v) {
    v.paint("b", [2, 3], [0, 6], [1, 8]).paint(".", [2, 3], [2, 4], [3, 6]);
    v.paint("a", [0, 2], [3, 4], [4, 5]).paint("l", [3, 9], [3, 4], [4, 5]);
    v.paint("l", 6, [3, 4], [2, 7]).paint("l", [7, 8], [3, 4], [3, 6]);
  },
});
