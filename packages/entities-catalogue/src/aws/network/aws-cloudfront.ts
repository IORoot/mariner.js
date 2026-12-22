import { awsProduct } from "../../cloud.ts";
import { hoop } from "../../shapes.ts";

/** A globe ringed by its edge locations. */
export const awsCloudfront = awsProduct({
  name: "Amazon CloudFront",
  category: "network",
  height: 10,
  draw(b, p) {
    const middle = [5, 5.5, 3.8] as const;
    b.box(p.body, [3.4, 1, 2.6], [6.6, 1.7, 5], { bevel: 0 });
    b.ball(p.body, middle, 3);
    hoop(b, p.white, middle, 3.02, 0.35, [0, 1, 0]);
    hoop(b, p.white, middle, 3.02, 0.35, [1, 0, 0.35]);
    b.ring(p.body, middle, 4, 0.22, { axis: "z" });
    b.move(
      "roll",
      middle,
      (edges) => {
        for (const turn of [0.25, 1.25, 2.25, 3.25]) {
          const angle = (turn * Math.PI) / 2;
          edges.ball(p.light, [5 + Math.cos(angle) * 3.7, 5.5 + Math.sin(angle) * 3.7, 3.8], 0.75, { glow: true });
        }
      },
      { period: 12 },
    );
  },
  voxels(v) {
    const from = (x: number, y: number, z: number) => Math.hypot(x - 4.5, y - 3, z - 5);
    v.paint("b", [1, 8], [0, 6], [1, 9], (x, y, z) => from(x, y, z) < 3.7);
    v.paint("l", [1, 8], [0, 6], [2, 8], (x, y, z) => from(x, y, z) < 3.7 && z === 5);
    for (const [x, z] of [
      [0, 2],
      [0, 8],
      [9, 2],
      [9, 8],
    ] as const)
      v.paint("l", x, 3, z);
  },
});
