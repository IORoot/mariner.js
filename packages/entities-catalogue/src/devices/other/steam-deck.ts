import { lamp, product, rounded } from "../../product.ts";

/** A wide black handheld: a stick and a square trackpad at each side of a wall of games. */
export const steamDeck = product({
  name: "Steam Deck",
  size: { width: 13, depth: 3, height: 6 },
  colours: { body: "#2a2c31", accent: "#b4bac3", light: "#a6d8ff" },
  iconSlots: [{ name: "screen", face: "front", u: 4, v: 1, width: 4, height: 4 }],
  draw(b, p) {
    b.slab(p.body, rounded([0.05, 0.05], [12.95, 5.9], 1.7), 1.3, 2.5, "z");
    // Grips swelling behind each end, triggers above.
    for (const x of [0.25, 10.35]) b.box(p.body, [x, 0.4, 0.1], [x + 2.4, 5.2, 1.5], { bevel: 0.6 });
    for (const x of [0.9, 10.3]) b.box(p.accent, [x, 5.6, 1.4], [x + 1.8, 5.98, 2.1], { bevel: 0.1 });
    for (const [x, inwards] of [
      [1.75, 1],
      [11.25, -1],
    ] as const) {
      const at = x + inwards * 0.35;
      b.cylinder(p.accent, [at, 4.3, 2.55], 0.72, 0.16, { axis: "z" });
      b.cylinder(p.body, [at, 4.3, 2.72], 0.52, 0.4, { axis: "z" });
      b.box(p.accent, [at - 0.75, 1.2, 2.45], [at + 0.75, 2.7, 2.62], { bevel: 0.08 });
      b.box(p.body, [at - 0.5, 1.45, 2.55], [at + 0.5, 2.45, 2.68], { bevel: 0.05 });
    }
    // The D-pad and the four buttons, squeezed outside the sticks.
    b.box(p.accent, [0.35, 3.75, 2.45], [1.15, 4.05, 2.6], { bevel: 0 });
    b.box(p.accent, [0.6, 3.5, 2.45], [0.9, 4.3, 2.6], { bevel: 0 });
    for (const [dx, dy] of [
      [0.3, 0],
      [-0.3, 0],
      [0, 0.35],
      [0, -0.35],
    ] as const)
      b.cylinder(p.accent, [12.2 + dx, 3.85 + dy, 2.52], 0.17, 0.14, { axis: "z" });
    // The screen: a banner over a row of covers.
    b.box(p.dark, [3.1, 0.55, 2.4], [9.9, 5.4, 2.58], { bevel: 0.05 });
    b.box(p.light, [3.4, 0.85, 2.5], [9.6, 5.1, 2.62], { bevel: 0 });
    b.box(p.white, [3.8, 4.3, 2.58], [6.4, 4.7, 2.68], { bevel: 0 });
    for (const [i, colour] of [p.red, p.accent, p.amber, p.green].entries())
      b.box(colour, [3.8 + i * 1.42, 1.3, 2.58], [4.95 + i * 1.42, 3.7, 2.68], { bevel: 0 });
    lamp(b, p.white, [8.8, 4.3, 2.58], [9.2, 4.7, 2.7], 2);
  },
  voxels(v) {
    v.paint("b", [0, 12], [1, 2], [0, 5]).paint("b", [0, 2], 0, [0, 4]).paint("b", [10, 12], 0, [0, 4]);
    v.paint(".", [0, 12], [0, 2], [0, 5], (x, _, z) => (x === 0 || x === 12) && (z === 0 || z === 5));
    v.paint("l", [3, 9], 2, [1, 4]);
    v.paint("b", [4, 8], 2, [2, 3], (x) => x % 2 === 0);
    for (const x of [1, 11]) v.paint("a", x, 2, 4).paint("a", x, 2, [1, 2]);
  },
});
