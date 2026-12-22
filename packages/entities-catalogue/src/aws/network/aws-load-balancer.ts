import { awsProduct } from "../../cloud.ts";
import { picture } from "../../google-cloud/picture.ts";

/** One way in, shared out between three targets. */
export const awsLoadBalancer = awsProduct({
  name: "Elastic Load Balancing",
  category: "network",
  height: 10,
  draw(b, p) {
    for (const y of [2.1, 5.5, 8.9]) {
      b.beam(p.body, [2.4, 5.5, 3.8], [8.4, y, 3.8], 0.8);
      b.box(p.body, [7.4, y - 1, 2.7], [9.6, y + 1, 4.9], { bevel: 0.1 });
      b.box(p.white, [7.8, y - 0.6, 2.6], [9.2, y + 0.6, 5], { bevel: 0 });
    }
    b.cylinder(p.body, [2.4, 5.5, 3.8], 2, 2.6, { axis: "z" });
    b.cylinder(p.white, [2.4, 5.5, 3.8], 1.5, 2.8, { axis: "z" });
    b.move("slide", [2.4, 5.5, 5.4], (request) => request.ball(p.light, [2.4, 5.5, 5.4], 0.8, { glow: true }), {
      period: 1.8,
      by: [5.4, 0, 0],
    });
  },
  voxels(v) {
    picture(v, [0, 4], 2, [
      ".......bbb",
      ".....llbbb",
      "bbb..l....",
      "bbb..l.bbb",
      "bbbllllbbb",
      "bbb..l.bbb",
      "bbb..l....",
      ".....llbbb",
      ".......bbb",
    ]);
  },
});
