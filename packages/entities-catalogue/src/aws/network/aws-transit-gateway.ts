import { awsProduct } from "../../cloud.ts";
import { picture } from "../../google-cloud/picture.ts";

/** One hub, and a network at each corner joined through it. */
export const awsTransitGateway = awsProduct({
  name: "AWS Transit Gateway",
  category: "network",
  height: 10,
  draw(b, p) {
    for (const x of [2.2, 7.8])
      for (const y of [2.7, 8.3]) {
        b.beam(p.body, [5, 5.5, 3.8], [x, y, 3.8], 1);
        b.cylinder(p.body, [x, y, 3.8], 1.6, 2, { axis: "z" });
        b.cylinder(p.white, [x, y, 3.8], 1, 2.2, { axis: "z" });
      }
    b.cylinder(p.body, [5, 5.5, 3.8], 2.3, 3.2, { axis: "z" });
    b.cylinder(p.white, [5, 5.5, 3.8], 1.7, 3.4, { axis: "z" });
    b.move("throb", [5, 5.5, 5.5], (hub) => hub.ball(p.light, [5, 5.5, 5.4], 1.1, { glow: true }), { period: 1.8 });
  },
  voxels(v) {
    picture(v, [0, 4], 2, [
      "bbb...bbb",
      "bbb...bbb",
      "bbbl.lbbb",
      "..lbbbl..",
      "...bbb...",
      "..lbbbl..",
      "bbbl.lbbb",
      "bbb...bbb",
      "bbb...bbb",
    ]);
    v.paint("l", 4, 5, 5);
  },
});
