import { awsProduct } from "../../cloud.ts";

/** A flight of steps, taken one after another. */
export const awsStepFunctions = awsProduct({
  name: "AWS Step Functions",
  category: "integration",
  height: 10,
  draw(b, p) {
    for (let step = 0; step < 4; step++) {
      const [x, top] = [0.4 + step * 2.3, 6.9 - step * 1.7];
      b.box(p.body, [x, 1, 1.2], [x + 2.3, top - 0.4, 6.6], { bevel: 0 });
      b.box(p.white, [x, top - 0.4, 1], [x + 2.45, top, 6.8], { bevel: 0 });
    }
    b.move("slide", [1.5, 8.8, 3.9], (run) => run.ball(p.light, [1.5, 8.8, 3.9], 0.95, { glow: true }), {
      period: 3.2,
      by: [6.9, -5.1, 0],
    });
  },
  voxels(v) {
    v.paint("b", [1, 8], [1, 6], [1, 7], (x, _, z) => z <= 7 - 2 * Math.floor((x - 1) / 2));
    v.paint("l", [3, 4], [3, 4], [6, 7]);
  },
});
