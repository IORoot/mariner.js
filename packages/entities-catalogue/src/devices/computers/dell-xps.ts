import { lamp, product } from "../../product.ts";
import { keyboard, leaning } from "./laptop.ts";

/** Silver outside and black carbon fibre inside, tapering to a thin front, its screen all but edgeless. */
export const dellXps = product({
  name: "Dell XPS",
  size: { width: 12, depth: 10, height: 8 },
  colours: { body: "#cfd3d8", accent: "#1d1e22", light: "#b7abff" },
  iconSlots: [{ name: "screen", face: "front", u: 3, v: 2, width: 6, height: 4, inset: 8 }],
  draw(b, p) {
    // The wedge: flat on top, rising underneath towards the front.
    b.slab(
      p.body,
      [
        [1.6, 0],
        [4, 0],
        [9.95, 0.6],
        [9.95, 0.85],
        [1.6, 0.85],
      ],
      0.05,
      11.95,
      "x",
    );
    b.box(p.accent, [0.3, 0.8, 2.3], [11.7, 0.92, 9.75], { bevel: 0.03 });
    // Black keys, lit from beneath.
    b.box(p.metal, [0.5, 0.85, 2.6], [11.5, 0.95, 6.4], { bevel: 0 });
    keyboard(b, p.accent, 0.96, [0.5, 2.6], [11.5, 6.4], 11);
    b.box(p.metal, [3.6, 0.88, 6.95], [8.4, 0.96, 9.4], { bevel: 0.03 });
    b.box(p.accent, [3.75, 0.9, 7.1], [8.25, 0.99, 9.25], { bevel: 0.03 });
    b.box(p.accent, [11.9, 0.35, 2.6], [11.98, 0.65, 3.6], { bevel: 0 });
    lamp(b, p.white, [5.4, 0.62, 9.9], [6.6, 0.8, 9.99], 3);
    // The lid, picture from edge to edge: hills at dusk.
    const lid = leaning(b, [0.85, 2.05], 0.24);
    lid(p.accent, [1.2, -0.2], [10.8, 0.4], -0.35, -0.05);
    lid(p.body, [0.05, 0.2], [11.95, 7.25], -0.35, -0.08);
    lid(p.accent, [0.1, 0.25], [11.9, 7.2], -0.1, 0);
    lid(p.light, [0.22, 0.6], [11.78, 7.08], -0.02, 0.04);
    lid(p.amber, [7.6, 3.6], [9.4, 5.4], 0.03, 0.07);
    lid(p.accent, [0.22, 0.6], [11.78, 1.7], 0.03, 0.09);
    lid(p.accent, [0.22, 1.6], [4.6, 2.9], 0.03, 0.09);
    lid(p.accent, [6.4, 1.6], [11.78, 2.4], 0.03, 0.09);
  },
  voxels(v) {
    v.paint("b", [0, 11], [1, 9], 0).paint("a", [0, 11], [2, 8], 0);
    v.paint("b", [1, 10], [3, 5], 0, (x, y) => (x + y) % 2 === 0);
    v.paint("b", [4, 7], 7, 0);
    v.paint("b", [0, 11], [0, 1], [1, 7]);
    v.paint("l", [0, 11], 1, [1, 6]);
    v.paint("a", [0, 11], 1, 1).paint("a", [0, 3], 1, 2);
  },
});
