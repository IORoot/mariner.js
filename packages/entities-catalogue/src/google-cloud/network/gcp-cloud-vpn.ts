import { googleCloudProduct } from "../../cloud.ts";
import { arc } from "../../shapes.ts";
import { picture } from "../../picture.ts";

/** A tunnel with a padlock on it, traffic passing through. */
export const gcpCloudVpn = googleCloudProduct({
  name: "Cloud VPN",
  height: 10,
  draw(b, p) {
    const tunnel = (outer: number, inner: number, bottom: number): [number, number][] => [
      [5 + outer, bottom],
      ...arc(5, 3.6, outer, 0, 180),
      [5 - outer, bottom],
      [5 - inner, bottom],
      ...arc(5, 3.6, inner, 180, 0),
      [5 + inner, bottom],
    ];
    b.slab(p.body, tunnel(3.7, 2.1, 1), 1, 6, "z");
    b.slab(p.white, tunnel(3.3, 2.5, 1), 0.9, 6.1, "z");
    b.move("slide", [5, 2.6, 5.4], (packet) => packet.ball(p.light, [5, 2.6, 5.4], 1.2, { glow: true }), {
      period: 2,
      by: [0, 0, -3.6],
    });
    b.box(p.light, [3.4, 6.6, 2.6], [6.6, 8.6, 4.6], { bevel: 0.1 });
    b.box(p.dark, [4.7, 7.2, 4.5], [5.3, 8.1, 4.7], { bevel: 0 });
    b.ring(p.body, [5, 8.6, 3.6], 0.95, 0.2, { axis: "z" });
  },
  voxels(v) {
    v.paint("b", [1, 8], [1, 5], [1, 5], (x, _, z) => Math.hypot(x - 4.5, z - 2) < 4);
    v.paint(".", [3, 6], [1, 5], [1, 3]);
    v.paint("a", [1, 8], 5, [1, 5], (x, _, z) => Math.abs(Math.hypot(x - 4.5, z - 2) - 3) < 0.55 && z < 5);
    picture(v, [0, 4], 2, ["....bb....", "...b..b...", "...llll...", "...llll..."], 6);
  },
});
