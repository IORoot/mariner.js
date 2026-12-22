import { googleCloudProduct } from "../../cloud.ts";
import { hoop } from "../../shapes.ts";

/** The world on an address bar: a name typed in, a place found. */
export const gcpCloudDns = googleCloudProduct({
  name: "Cloud DNS",
  height: 10,
  draw(b, p) {
    b.box(p.body, [0.7, 1, 1.6], [9.3, 4, 5.9], { bevel: 0.2 });
    b.box(p.white, [1.4, 1.8, 5.8], [8.6, 3.2, 6.05], { bevel: 0 });
    b.box(p.body, [1.9, 2.2, 6], [5.6, 2.8, 6.15], { bevel: 0 });
    b.move(
      "blink",
      [7.5, 2.5, 6.1],
      (go) => go.box(p.light, [6.8, 1.95, 6], [8.3, 3.05, 6.2], { glow: true, bevel: 0 }),
      {
        period: 1.6,
      },
    );
    const centre = [5, 6.8, 3.7] as const;
    b.ball(p.body, centre, 2.95);
    for (const normal of [
      [0, 1, 0],
      [1, 0, 0],
      [0, 0, 1],
    ] as const)
      hoop(b, p.white, centre, 2.92, 0.3, normal);
  },
  voxels(v) {
    v.paint("b", [0, 9], [2, 5], [1, 3]);
    v.paint("a", [1, 5], 5, 2).paint("l", [7, 8], 5, 2);
    const inside = (x: number, y: number, z: number) => Math.hypot(x - 4.5, y - 3, z - 6.5) < 3.4;
    v.paint("b", [1, 8], [0, 6], [4, 9], inside);
    v.paint("a", [1, 8], [0, 6], [4, 9], (x, y, z) => inside(x, y, z) && z === 6);
  },
});
