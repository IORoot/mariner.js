import { googleCloudProduct } from "../../cloud.ts";
import { picture } from "../../picture.ts";

/** One box sharing its traffic out among three below. */
export const gcpLoadBalancing = googleCloudProduct({
  name: "Cloud Load Balancing",
  height: 10,
  draw(b, p) {
    b.box(p.body, [4.65, 3, 3.3], [5.35, 7.5, 4], { bevel: 0 });
    b.box(p.body, [1.15, 4.9, 3.3], [8.85, 5.6, 4], { bevel: 0 });
    for (const x of [1.15, 8.15]) b.box(p.body, [x, 3, 3.3], [x + 0.7, 5.2, 4], { bevel: 0 });
    const box = (x: number, y: number, side: number) => {
      const half = side / 2;
      b.box(p.body, [x - half, y, 2.9], [x + half, y + side, 4.4], { bevel: 0.1 });
      b.box(p.white, [x - half + 0.5, y + 0.5, 2.8], [x + half - 0.5, y + side - 0.5, 4.5], { bevel: 0 });
    };
    box(5, 6.9, 3);
    for (const x of [1.5, 5, 8.5]) box(x, 1, 2.3);
    b.move("slide", [5, 6.4, 4.4], (load) => load.ball(p.light, [5, 6.4, 4.4], 0.75, { glow: true }), {
      period: 1.6,
      by: [0, -2.2, 0],
    });
  },
  voxels(v) {
    picture(v, [0, 4], 2, [
      "...bbbb...",
      "...baab...",
      "...bbbb...",
      "....ll....",
      ".bbbbbbbb.",
      ".b..bb..b.",
      "bbb.bb.bbb",
      "bab.aa.bab",
      "bbb.bb.bbb",
    ]);
  },
});
