import { awsProduct } from "../../cloud.ts";
import { picture } from "../../google-cloud/picture.ts";

/** Where the cables hang from and to: down to the road, up over a tower, and down to the middle. */
const CABLE = [
  [0.3, 4],
  [1.5, 6.2],
  [2.7, 9.2],
  [3.7, 6.6],
  [5, 5.6],
  [6.3, 6.6],
  [7.3, 9.2],
  [8.5, 6.2],
  [9.7, 4],
] as const;

/** A bridge, with events crossing it. */
export const awsEventbridge = awsProduct({
  name: "Amazon EventBridge",
  category: "integration",
  height: 10,
  draw(b, p) {
    b.box(p.body, [0.2, 3, 1.8], [9.8, 4, 6], { bevel: 0.05 });
    b.box(p.white, [0.2, 3.3, 1.7], [9.9, 3.7, 6.1], { bevel: 0 });
    for (const x of [2.2, 6.8]) {
      for (const z of [1.5, 5.4]) b.box(p.body, [x, 1, z], [x + 1, 9.6, z + 0.9], { bevel: 0 });
      b.box(p.body, [x, 7.8, 1.5], [x + 1, 8.6, 6.3], { bevel: 0 });
    }
    for (const z of [1.95, 5.85])
      for (const [i, [x, y]] of CABLE.slice(1).entries())
        b.beam(p.white, [CABLE[i]![0], CABLE[i]![1], z], [x, y, z], 0.35);
    // A step apart and moving by a step, so that one is always in view.
    b.move(
      "slide",
      [3.65, 4.9, 3.9],
      (events) => {
        for (const x of [1, 3.65, 6.3]) events.ball(p.light, [x, 4.9, 3.9], 0.95, { glow: true });
      },
      { period: 1.6, by: [2.65, 0, 0] },
    );
  },
  voxels(v) {
    v.paint("b", [0, 9], [1, 5], 3);
    // Cables on the far side alone, to leave the event in view.
    picture(v, [0, 1], 1, ["..b....b..", ".bbb..bbb.", ".bbb..bbb.", "b.bbbbbb.b", "b.b.bb.b.b"], 4);
    for (const x of [2, 7]) v.paint("b", x, 5, [1, 8]);
    for (const x of [2, 7]) v.paint("b", x, 1, [1, 2]);
    v.paint("l", [4, 5], [3, 4], [4, 5]);
  },
});
