import { awsProduct } from "../../cloud.ts";
import { arrow, turned } from "../../shapes.ts";

const OUT = turned(arrow(0, 8.7, 5, 1.7, 2.7), -1, [0.4, 5.5]);

/** A wall with one way through it, and that is out. */
export const awsNatGateway = awsProduct({
  name: "NAT Gateway",
  category: "network",
  height: 10,
  draw(b, p) {
    b.box(p.body, [2.4, 1, 0.7], [4.2, 9.9, 6.8], { bevel: 0.1 });
    b.box(p.accent, [2.3, 2.1, 1.6], [4.3, 8.9, 5.9], { bevel: 0 });
    b.move("slide", [5, 5.5, 3.7], (out) => out.slab(p.light, OUT, 3.1, 4.3, "z"), { period: 1.8, by: [0.6, 0, 0] });
  },
  voxels(v) {
    v.paint("b", [2, 3], [0, 6], [1, 9]);
    v.paint("a", 3, [1, 5], [2, 8]);
    v.paint("l", [0, 9], 3, 5).paint("l", 7, 3, [3, 7]).paint("l", 8, 3, [4, 6]);
  },
});
