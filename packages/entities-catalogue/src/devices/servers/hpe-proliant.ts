import { lamp, product } from "../../product.ts";

/** A DL380: two rack units of bare steel, its drives standing in two cages, green lights at the right. */
export const hpeProliant = product({
  name: "HPE ProLiant",
  size: { width: 14, depth: 13, height: 4 },
  colours: { body: "#ccd0d3", accent: "#26292c", light: "#01a982" },
  iconSlots: [{ name: "top", face: "top", u: 3, v: 4, width: 8, height: 7 }],
  draw(b, p) {
    b.box(p.body, [0.4, 0.1, 0.25], [13.6, 3.98, 12.2], { bevel: 0.05 });
    // The lid is ribbed from front to back, with its latch at one side.
    for (const x of [1.6, 12.1]) b.box(p.accent, [x, 3.94, 0.8], [x + 0.3, 4, 11.4], { bevel: 0 });
    b.box(p.accent, [5, 3.9, 10], [9, 3.99, 11.4], { bevel: 0.1 });
    b.box(p.light, [5.4, 3.92, 10.35], [6.5, 4, 11.05], { bevel: 0.05 });
    b.box(p.body, [0.02, 0.02, 12.1], [13.98, 3.98, 12.6], { bevel: 0.12 });
    for (const cage of [0.7, 6.05]) {
      b.box(p.accent, [cage, 0.3, 12.5], [cage + 5.1, 3.7, 12.72], { bevel: 0.05 });
      for (let i = 0; i < 5; i++) {
        const x = cage + 0.25 + i * 0.95;
        b.box(p.body, [x, 0.5, 12.65], [x + 0.6, 3.5, 12.85], { bevel: 0.05 });
        b.box(p.red, [x + 0.08, 0.62, 12.8], [x + 0.52, 1.15, 12.92], { bevel: 0 });
      }
    }
    b.box(p.accent, [11.45, 0.3, 12.5], [13.6, 3.7, 12.72], { bevel: 0.05 });
    b.box(p.light, [11.8, 2.3, 12.65], [13.25, 3.3, 12.85], { bevel: 0.05, glow: true });
    lamp(b, p.light, [11.8, 1.3, 12.65], [12.3, 1.8, 12.85], 2);
    b.box(p.metal, [12.7, 0.7, 12.65], [13.25, 1.8, 12.85], { bevel: 0 });
    // Behind: power supplies side by side at one end, cards at the other.
    for (const x of [0.8, 3]) {
      b.box(p.accent, [x, 0.5, 0.08], [x + 1.9, 3.5, 0.4], { bevel: 0.08 });
      b.ring(p.metal, [x + 0.95, 1.6, 0.1], 0.6, 0.1, { axis: "z" });
    }
    for (const y of [0.6, 1.6, 2.6]) b.box(p.accent, [5.6, y, 0.15], [13, y + 0.65, 0.4], { bevel: 0 });
  },
  voxels(v) {
    v.paint("b", [0, 13], [0, 12], [0, 3]);
    // Drives stand in stripes, clear of the lid.
    v.paint("a", [1, 9], 12, [0, 2], (x) => x % 2 === 1);
    v.paint("a", [11, 12], 12, [0, 2]).paint("l", [11, 12], 12, 2);
    v.paint("a", 1, [1, 10], 3).paint("a", 12, [1, 10], 3);
    v.paint("a", [1, 2], 0, [1, 2]).paint("a", [4, 5], 0, [1, 2]).paint("a", [7, 12], 0, 1);
  },
});
