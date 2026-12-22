import { awsProduct } from "../../cloud.ts";
import { inset } from "../../shapes.ts";

const BACK: [number, number][] = [
  [0.7, 1],
  [9.3, 1],
  [9.3, 7.9],
  [5, 7.9],
  [4.1, 9.2],
  [0.7, 9.2],
];

/** An open folder with files in it. */
export const awsEfs = awsProduct({
  name: "Amazon EFS",
  category: "storage",
  height: 10,
  draw(b, p) {
    b.slab(p.body, BACK, 1.4, 2.4, "z");
    b.slab(p.white, inset(BACK, 0.6), 1.3, 1.5, "z");
    b.box(p.white, [1.7, 1.5, 2.9], [7.3, 8.4, 3.3], { bevel: 0 });
    b.move("bob", [5.6, 6, 4], (file) => file.box(p.light, [2.9, 1.8, 3.8], [8.4, 7.4, 4.2], { bevel: 0 }), {
      period: 3,
    });
    b.box(p.body, [0.7, 1, 4.7], [9.3, 5.9, 5.8], { bevel: 0.15 });
    b.box(p.white, [1.5, 1.8, 5.7], [8.5, 3, 5.9], { bevel: 0 });
  },
  voxels(v) {
    v.paint("b", [0, 9], 1, [1, 8]).paint("b", [0, 4], 1, 9);
    v.paint("l", [2, 8], 3, [1, 7]);
    v.paint("b", [0, 9], 5, [1, 5]).paint("a", [2, 7], 5, 3);
  },
});
