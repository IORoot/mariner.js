import { googleCloudProduct } from "../../cloud.ts";
import { arrow, turned } from "../../shapes.ts";

const [X, Z] = [5, 3.65];

/** A router: arrows crossing on top of it, two in and two out. */
export const gcpCloudRouter = googleCloudProduct({
  name: "Cloud Router",
  height: 6,
  draw(b, p) {
    b.cylinder(p.body, [X, 2.6, Z], 3.35, 3.2);
    b.cylinder(p.white, [X, 2.6, Z], 3.4, 0.6);
    for (const quarters of [0, 1, 2, 3]) {
      // Those to the left and right point outwards, the others in.
      const [tail, tip] = quarters % 2 ? [1, 3.3] : [-3.2, -0.9];
      b.slab(p.white, turned(arrow(tail, tip, 2.2, 0.9, 1.3), quarters, [X, Z]), 4.1, 4.7, "y");
    }
    b.move("throb", [X, 4.8, Z], (hub) => hub.ball(p.light, [X, 4.9, Z], 0.9, { glow: true }), { period: 1.8 });
  },
  voxels(v) {
    const inside = (x: number, y: number) => Math.hypot(x - 4.5, y - 3) < 4;
    v.paint("b", [1, 8], [0, 6], [1, 4], inside).paint("a", [1, 8], [0, 6], 2, inside);
    v.paint("a", [1, 8], 3, 5).paint("a", [4, 5], [0, 6], 5);
    v.paint("a", 2, [2, 4], 5).paint("a", 7, [2, 4], 5);
    v.paint("l", [4, 5], 3, 5);
  },
});
