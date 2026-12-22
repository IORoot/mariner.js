import { awsProduct } from "../../cloud.ts";

/** A processor standing on its pins, a spark of work at its core. */
export const awsEc2 = awsProduct({
  name: "Amazon EC2",
  category: "compute",
  height: 10,
  draw(b, p) {
    for (const at of [-2, 0, 2]) {
      b.box(p.body, [5 + at - 0.45, 1, 3.3], [5 + at + 0.45, 10, 4.5], { bevel: 0.1 });
      b.box(p.body, [0.5, 5.5 + at - 0.45, 3.3], [9.5, 5.5 + at + 0.45, 4.5], { bevel: 0.1 });
    }
    b.box(p.body, [1.7, 2.2, 2.6], [8.3, 8.8, 5.2], { bevel: 0.15 });
    b.box(p.white, [2.4, 2.9, 2.5], [7.6, 8.1, 5.3], { bevel: 0 });
    b.box(p.accent, [3.2, 3.7, 2.4], [6.8, 7.3, 5.4], { bevel: 0 });
    b.move("throb", [5, 5.5, 5.5], (core) => core.box(p.light, [4.1, 4.6, 5.3], [5.9, 6.4, 5.7], { glow: true }), {
      period: 1.6,
    });
  },
  voxels(v) {
    v.paint("b", [1, 9], 3, [1, 9], (x, _, z) => [3, 5, 7].includes(x) || [3, 5, 7].includes(z));
    v.paint("b", [2, 8], [3, 4], [2, 8]);
    v.paint("a", [3, 7], 4, [3, 7]).paint("l", [4, 6], 4, [4, 6]);
  },
});
