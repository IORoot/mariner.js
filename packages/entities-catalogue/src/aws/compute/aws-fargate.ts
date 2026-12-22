import { awsProduct } from "../../cloud.ts";

/** A pile of containers floating on layers of nothing much: no servers beneath. */
export const awsFargate = awsProduct({
  name: "AWS Fargate",
  category: "compute",
  height: 10,
  draw(b, p) {
    b.box(p.white, [1.4, 1.5, 0.6], [8.6, 2, 6.9], { bevel: 0 });
    b.box(p.body, [1.4, 2.7, 0.6], [8.6, 3.3, 6.9], { bevel: 0 });
    const container = (brush: typeof b, colour: string, x: number, y: number, z: number) => {
      brush.box(colour, [x, y, z], [x + 2.8, y + 2.7, z + 2.8], { bevel: 0.1 });
      brush.box(p.white, [x + 1.05, y - 0.05, z - 0.05], [x + 1.75, y + 2.75, z + 2.85], { bevel: 0 });
    };
    container(b, p.body, 1.9, 4, 2.6);
    container(b, p.body, 5.3, 4, 2.6);
    b.move("bob", [5, 8.3, 4], (top) => container(top, p.light, 3.6, 7.1, 2.6), { period: 3 });
  },
  voxels(v) {
    v.paint("b", [1, 8], [0, 6], 2);
    v.paint("b", [1, 3], [2, 4], [4, 6]).paint("b", [5, 7], [2, 4], [4, 6]);
    v.paint("l", [3, 5], [2, 4], [7, 9]);
  },
});
