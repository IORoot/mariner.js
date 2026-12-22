import type { Brush } from "@mariner/renderer-three-base/brush";
import { product, rounded } from "../../product.ts";

/** The tower: a steel frame that makes its feet and handles, and a front drilled like a cheese grater. */
export const macPro = product({
  name: "Mac Pro",
  size: { width: 8, depth: 12, height: 15 },
  colours: { body: "#d3d5d8", accent: "#1d1d1f", light: "#ffffff" },
  iconSlots: [{ name: "side", face: "right", u: 3, v: 4, width: 6, height: 6 }],
  draw(b, p) {
    b.slab(p.body, rounded([0.05, 0.1], [7.95, 11.85], 0.9), 1, 12.4, "y");
    // Two hoops of steel tube, from the feet to the handles over the top.
    const hoop = (brush: Brush, z: number) => {
      for (const x of [1.1, 6.9]) {
        brush.cylinder(p.body, [x, 0.5, z], 0.5, 1);
        brush.cylinder(p.body, [x, 13.1, z], 0.42, 1.5);
        brush.ball(p.body, [x === 1.1 ? 1.25 : 6.75, 14, z], 0.5);
      }
      brush.cylinder(p.body, [4, 14.45, z], 0.42, 4.6, { axis: "x" });
      brush.beam(p.body, [1.2, 13.8, z], [1.8, 14.45, z], 0.42);
      brush.beam(p.body, [6.8, 13.8, z], [6.2, 14.45, z], 0.42);
    };
    hoop(b, 10.4);
    hoop(b, 1.6);
    // The latch between them, and the lit power button with two ports in front of it.
    b.cylinder(p.metal, [4, 12.5, 6], 1.5, 0.3);
    b.box(p.accent, [2.8, 12.6, 5.8], [5.2, 12.72, 6.2], { bevel: 0 });
    b.cylinder(p.accent, [4, 12.42, 8.9], 0.5, 0.14);
    b.move("blink", [4, 12.5, 8.9], (lit) => lit.cylinder(p.light, [4, 12.5, 8.9], 0.28, 0.12, { glow: true }), {
      period: 2.4,
    });
    for (const x of [2, 5.3]) b.box(p.accent, [x, 12.35, 8.75], [x + 0.7, 12.46, 9.05], { bevel: 0 });
    // The drilled holes, each row between the last one's, over the whole front and half the back.
    for (let row = 0; row < 8; row++)
      for (let i = 0; i < 4 - (row % 2); i++)
        for (const z of row < 4 ? [11.86, 0.12] : [11.86])
          b.cylinder(p.accent, [1.45 + (row % 2) * 0.85 + i * 1.7, 11.45 - row * 1.32, z], 0.66, 0.2, { axis: "z" });
  },
  voxels(v) {
    v.paint("b", [0, 7], [0, 11], [1, 11]);
    for (const y of [1, 10]) {
      v.paint("b", 1, y, [0, 14]).paint("b", 6, y, [0, 14]).paint("b", [1, 6], y, 14);
    }
    v.paint("a", [1, 6], 11, [2, 10], (x, _, z) => (x + z) % 2 === 0);
    v.paint("a", [1, 6], 0, [2, 10], (x, _, z) => (x + z) % 2 === 0);
    v.paint("a", [3, 4], [5, 6], 11).paint("l", 4, 8, 11);
  },
});
