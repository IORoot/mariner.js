import { azureProduct } from "../../cloud.ts";
import { picture } from "../../google-cloud/picture.ts";

/** Three sites joined in a triangle by lines of their own, traffic running along the lowest. */
export const azureExpressroute = azureProduct({
  name: "Azure ExpressRoute",
  height: 10,
  draw(b, p) {
    const sites = [
      [5, 8.2],
      [1.95, 2.75],
      [8.05, 2.75],
    ] as const;
    for (const [i, [x, y]] of sites.entries()) {
      const [toX, toY] = sites[(i + 1) % 3]!;
      b.beam(p.light, [x, y, 3.6], [toX, toY, 3.6], 0.9);
      b.cylinder(p.body, [x, y, 3.6], 1.7, 2, { axis: "z" });
      b.cylinder(p.white, [x, y, 3.6], 1.1, 2.3, { axis: "z" });
    }
    b.move("slide", [3.6, 2.75, 4.3], (packet) => packet.ball(p.light, [3.6, 2.75, 4.3], 0.75, { glow: true }), {
      period: 1.2,
      by: [2.8, 0, 0],
    });
  },
  voxels(v) {
    picture(v, [0, 4], 2, [
      "....ll....",
      "....ll....",
      "...bbbb...",
      "...b..b...",
      "..bb..bb..",
      "..b....b..",
      ".bb....bb.",
      "llbbbbbbll",
      "ll......ll",
    ]);
  },
});
