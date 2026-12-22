import { awsProduct } from "../../cloud.ts";
import { arrow, inset, turned } from "../../shapes.ts";

/** A shipping container with an image being pushed into it. */
export const awsEcr = awsProduct({
  name: "Amazon ECR",
  category: "compute",
  height: 10,
  draw(b, p) {
    b.box(p.body, [0.8, 1, 1], [9.2, 5.4, 5.9], { bevel: 0.1 });
    for (let x = 1.4; x < 8.5; x += 1.3) b.box(p.white, [x, 1.6, 0.9], [x + 0.6, 4.8, 6], { bevel: 0 });
    for (const z of [1.5, 3.65]) b.box(p.white, [9.1, 1.6, z], [9.3, 4.8, z + 1.75], { bevel: 0 });
    const down = turned(arrow(0, 4.2, 4.4, 1.8, 2.2), 2, [5, 9.9]);
    b.move(
      "bob",
      [5, 7.8, 3.5],
      (image) => {
        image.slab(p.body, down, 2.7, 4.3, "z");
        image.slab(p.white, inset(down, 0.42), 2.6, 4.4, "z");
      },
      { period: 2.4 },
    );
  },
  voxels(v) {
    v.paint("b", [0, 8], [1, 5], [1, 4]);
    v.paint("a", [1, 7], 5, [2, 3], (x) => x % 2 === 1).paint("a", 8, [2, 4], [2, 3], (_, y) => y !== 3);
    v.paint("l", 4, [3, 4], [6, 9]).paint("l", [3, 5], [3, 4], 7);
  },
});
