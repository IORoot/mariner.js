import { awsProduct } from "../../cloud.ts";

/** A bucket, its handle up, with objects in it. */
export const awsS3 = awsProduct({
  name: "Amazon S3",
  category: "storage",
  height: 10,
  draw(b, p) {
    const bands = 6;
    for (let i = 0; i < bands; i++) b.cylinder(p.body, [5, 1.45 + i * 0.9, 3.6], 2.35 + i * 0.17, 0.9);
    b.cylinder(p.white, [5, 3.7, 3.6], 2.95, 0.6);
    b.cylinder(p.white, [5, 6.6, 3.6], 3.45, 0.6);
    b.cylinder(p.accent, [5, 6.92, 3.6], 2.9, 0.1);
    b.ring(p.metal, [5, 6.7, 3.6], 2.9, 0.4, { axis: "z" });
    b.box(p.white, [5.2, 6.9, 2], [6.9, 8, 3.7], { bevel: 0.1 });
    b.move("bob", [4, 7.6, 4.4], (object) => object.ball(p.light, [4, 7.6, 4.4], 1, { glow: true }), { period: 2.6 });
  },
  voxels(v) {
    const tub = (key: "a" | "b", inset: number, [from, to]: [number, number]) =>
      v.paint(key, [1 + inset, 8 - inset], [inset, 6 - inset], [from, to], (x, y) => {
        return Math.min(x - 1, 8 - x) + Math.min(y, 6 - y) > inset * 2;
      });
    tub("b", 1, [1, 3]);
    tub("b", 0, [4, 6]);
    tub("a", 1, [6, 6]);
    v.paint("l", [3, 4], [3, 4], [6, 7]);
    v.paint("b", 1, 3, [7, 8]).paint("b", 8, 3, [7, 8]).paint("b", [2, 7], 3, 9);
  },
});
