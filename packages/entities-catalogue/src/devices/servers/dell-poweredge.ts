import { lamp, product } from "../../product.ts";
import { hexagon } from "../../shapes.ts";

/** An R760: two rack units of steel behind a honeycomb bezel, a lit panel at its left. */
export const dellPoweredge = product({
  name: "Dell PowerEdge",
  size: { width: 14, depth: 13, height: 4 },
  colours: { body: "#b9bfc6", accent: "#17191d", light: "#2f9bff" },
  iconSlots: [{ name: "top", face: "top", u: 3, v: 3, width: 8, height: 7 }],
  draw(b, p) {
    b.box(p.body, [0.4, 0.1, 0.25], [13.6, 3.98, 12.2], { bevel: 0.05 });
    // The lid's seam, and the blue latch that frees it.
    b.box(p.accent, [0.5, 3.94, 9.95], [13.5, 4, 10.15], { bevel: 0 });
    b.box(p.accent, [5.8, 3.9, 10.6], [8.2, 3.99, 11.6], { bevel: 0.1 });
    b.box(p.light, [6.2, 3.92, 10.85], [7.8, 4, 11.35], { bevel: 0.05 });
    // The bezel between its ears.
    b.box(p.accent, [0.02, 0.02, 12.1], [13.98, 3.98, 12.6], { bevel: 0.15 });
    b.box(p.body, [1.7, 0.2, 12.5], [12.3, 3.8, 12.85], { bevel: 0.12 });
    for (let row = 0; row < 3; row++)
      for (let i = 0; i < 9 - (row % 2); i++)
        b.slab(p.accent, hexagon(2.6 + (row % 2) * 0.55 + i * 1.1, 1.05 + row * 0.95, 0.53), 12.8, 12.95, "z");
    b.box(p.light, [0.35, 0.5, 12.55], [0.65, 3.5, 12.75], { bevel: 0 });
    lamp(b, p.light, [0.95, 2.7, 12.5], [1.4, 3.2, 12.75], 2);
    b.cylinder(p.metal, [13.1, 3, 12.65], 0.4, 0.2, { axis: "z" });
    b.box(p.metal, [12.75, 0.7, 12.55], [13.45, 1.7, 12.75], { bevel: 0 });
    // Vents down the right side.
    for (let i = 0; i < 5; i++) b.box(p.accent, [13.55, 1, 5.5 + i * 0.9], [13.68, 3, 5.9 + i * 0.9], { bevel: 0 });
    // Behind: two power supplies with their fans, cards and ports.
    for (const x of [0.9, 10.3]) {
      b.box(p.accent, [x, 0.5, 0.08], [x + 2.8, 3.5, 0.4], { bevel: 0.08 });
      b.ring(p.metal, [x + 1, 2, 0.1], 0.72, 0.1, { axis: "z" });
      b.box(p.metal, [x + 2, 1.2, 0.02], [x + 2.5, 2.8, 0.2], { bevel: 0 });
    }
    for (const x of [4.2, 6.2, 8.2]) b.box(p.accent, [x, 2.4, 0.15], [x + 1.6, 3.4, 0.4], { bevel: 0 });
    for (let i = 0; i < 5; i++) b.box(p.accent, [4.2 + i * 1.15, 0.7, 0.15], [5 + i * 1.15, 1.5, 0.4], { bevel: 0 });
  },
  voxels(v) {
    v.paint("b", [0, 13], [0, 12], [0, 3]);
    v.paint("a", [0, 13], 12, [0, 3]);
    // Ears dark, the honeycomb between them.
    v.paint("b", [2, 11], 12, [0, 2], (x, _, z) => (x + z) % 2 === 0);
    v.paint("l", 0, 12, [1, 2]);
    v.paint("a", [0, 13], 9, 3).paint("l", [6, 7], 10, 3);
    v.paint("a", [1, 3], 0, [1, 2])
      .paint("a", [10, 12], 0, [1, 2])
      .paint("a", [5, 8], 0, 1, (x) => x !== 6);
  },
});
