import { awsProduct } from "../../cloud.ts";

/** Eight blocks making one, the nearest lit and on its way out. */
export const awsEbs = awsProduct({
  name: "Amazon EBS",
  category: "storage",
  height: 10,
  draw(b, p) {
    const side = 2.9;
    const step = side + 0.45;
    const block = (brush: typeof b, colour: string, x: number, y: number, z: number) =>
      brush.box(colour, [x, y, z], [x + side, y + side, z + side], { bevel: 0.15 });
    b.box(p.white, [2.1, 1, 0.8], [7.9, 7, 6.6], { bevel: 0 });
    for (const x of [0, 1])
      for (const y of [0, 1])
        for (const z of [0, 1]) if (!(x && y && z)) block(b, p.body, 1.9 + x * step, 1.05 + y * step, 0.6 + z * step);
    b.move("bob", [6.7, 8, 5.4], (lit) => block(lit, p.light, 1.9 + step, 6.9, 0.6 + step), { period: 3 });
  },
  voxels(v) {
    v.paint("b", [1, 7], [0, 6], [1, 7]);
    v.paint("a", [1, 7], [0, 6], [1, 7], (x, y, z) => x === 4 || y === 3 || z === 4);
    v.paint(".", [5, 7], [4, 6], [5, 7]).paint("l", [5, 7], [4, 6], [6, 8]);
  },
});
