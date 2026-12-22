import { lamp, product, rounded } from "../../product.ts";

/** Open, in silver: black keys, a trackpad as wide as a hand, and a screen with a notch. */
export const macbookPro = product({
  name: "MacBook Pro",
  size: { width: 13, depth: 9, height: 9 },
  colours: { body: "#d5d7da", accent: "#17171a", light: "#a9d2ff" },
  iconSlots: [{ name: "screen", face: "front", inset: 8, u: 4, v: 2, width: 5, height: 5 }],
  draw(b, p) {
    b.box(p.dark, [0.8, 0, 1.6], [12.2, 0.2, 8.2], { bevel: 0 });
    b.slab(p.body, rounded([0.05, 0.9], [12.95, 8.95], 0.8), 0.15, 0.95, "y");
    // The keys, over their black well, between the speakers.
    b.box(p.accent, [1.7, 0.9, 1.6], [11.3, 1, 5.4], { bevel: 0 });
    for (let row = 0; row < 4; row++)
      for (let key = 0; key < 9; key++) {
        const [x, z] = [1.85 + key * 1.04, 1.75 + row * 0.9];
        if (row === 3 && key > 2 && key < 7) continue;
        b.box(p.dark, [x, 0.98, z], [x + 0.85, 1.08, z + 0.7], { bevel: 0 });
      }
    b.box(p.dark, [4.97, 0.98, 4.45], [8.94, 1.08, 5.15], { bevel: 0 });
    for (const x of [0.7, 11.9]) b.box(p.metal, [x, 0.93, 1.8], [x + 0.45, 0.98, 5.2], { bevel: 0 });
    b.slab(p.metal, rounded([4.1, 5.85], [8.9, 8.6], 0.3), 0.93, 1, "y");
    // Ports: HDMI and Thunderbolt on the right, and the lip for a finger.
    b.box(p.accent, [12.9, 0.4, 2.4], [12.98, 0.75, 3.5], { bevel: 0 });
    b.box(p.accent, [12.9, 0.4, 4.2], [12.98, 0.7, 5], { bevel: 0.1 });
    b.box(p.accent, [12.9, 0.4, 5.7], [12.98, 0.7, 7.6], { bevel: 0 });
    b.box(p.accent, [5.6, 0.72, 8.85], [7.4, 0.96, 8.97], { bevel: 0 });
    // The lid.
    b.cylinder(p.accent, [6.5, 0.95, 0.75], 0.3, 10.5, { axis: "x" });
    b.slab(p.body, rounded([0.05, 1], [12.95, 8.98], 0.7), 0.1, 0.75, "z");
    b.slab(p.accent, rounded([0.2, 1.15], [12.8, 8.83], 0.6), 0.73, 0.88, "z");
    b.slab(p.light, rounded([0.6, 1.75], [12.4, 8.45], 0.35), 0.86, 0.94, "z");
    b.slab(
      p.blue,
      [
        [0.7, 1.8],
        [12.3, 1.8],
        [12.3, 4.6],
        [10, 5.8],
        [7.4, 4.9],
        [4.6, 3.4],
        [2.4, 3.5],
        [0.7, 4.4],
      ],
      0.92,
      0.97,
      "z",
    );
    b.box(p.accent, [5.3, 7.85, 0.9], [7.7, 8.6, 1], { bevel: 0.12 });
    lamp(b, p.green, [6.3, 8.1, 0.98], [6.6, 8.4, 1.04], 3);
    // A window of code, and the dock.
    b.box(p.accent, [1.5, 3.7, 0.95], [6.2, 7.3, 1], { bevel: 0.15 });
    for (const [i, colour] of [p.red, p.amber, p.green].entries())
      b.box(colour, [1.8 + i * 0.5, 6.7, 0.98], [2.1 + i * 0.5, 7, 1.03], { bevel: 0 });
    for (const [i, width] of [2.6, 3.6, 1.8].entries())
      b.box([p.green, p.white, p.amber][i]!, [1.9, 5.8 - i * 0.7, 0.98], [1.9 + width, 6.1 - i * 0.7, 1.03], {
        bevel: 0,
      });
    b.box(p.white, [3.4, 1.95, 0.95], [9.6, 2.85, 1], { bevel: 0.25 });
    for (const [i, colour] of [p.blue, p.red, p.green, p.amber, p.accent].entries())
      b.box(colour, [3.75 + i * 1.18, 2.1, 0.98], [4.4 + i * 1.18, 2.7, 1.04], { bevel: 0 });
  },
  voxels(v) {
    v.paint("b", [0, 12], [1, 8], 0);
    v.paint("a", [2, 10], [2, 4], 0, (x, y) => (x + y) % 2 === 0);
    v.paint("l", [5, 7], [6, 7], 0);
    v.paint("b", [0, 12], 0, [0, 8]);
    v.paint("a", [0, 12], 0, [1, 8], (x, _, z) => x === 0 || x === 12 || z === 1 || z === 8);
    v.paint("l", [1, 11], 0, [2, 7]).paint("a", [5, 7], 0, 7);
    v.paint("a", [2, 5], 0, [4, 5]).paint("b", [4, 8], 0, 2);
  },
});
