import { product, rounded } from "../../product.ts";
import { keyboard, leaning } from "./laptop.ts";

/** Thick and dark, its lid hinged well forward of a vented tail that wears a ring of light. */
export const alienwareLaptop = product({
  name: "Alienware laptop",
  size: { width: 14, depth: 13, height: 9 },
  colours: { body: "#474d5c", accent: "#15161b", light: "#19e6ee" },
  iconSlots: [{ name: "screen", face: "front", u: 4, v: 3, width: 6, height: 4, inset: 9 }],
  draw(b, p) {
    b.slab(p.body, rounded([0.6, 0.1], [13.4, 5], 1.6), 0.15, 1.75, "y");
    b.box(p.body, [0.05, 0, 3.6], [13.95, 1.5, 12.9], { bevel: 0.25 });
    b.box(p.accent, [0.5, 1.42, 4.6], [13.5, 1.55, 12.5], { bevel: 0.05 });
    // The four lit zones of its keyboard.
    const zones = [p.red, p.amber, p.green, p.light];
    keyboard(b, (along) => zones[Math.floor(along * 4)]!, 1.56, [0.8, 5], [13.2, 9.2], 12);
    b.box(p.body, [4.6, 1.5, 9.7], [9.4, 1.62, 12.2], { bevel: 0.05 });
    // Light along the front, and vents down the side.
    for (const x of [0.7, 8.6]) b.box(p.light, [x, 0.5, 12.85], [x + 4.7, 0.95, 12.98], { bevel: 0, glow: true });
    for (let i = 0; i < 4; i++) b.box(p.accent, [13.9, 0.4, 4.6 + i * 0.8], [13.99, 1.15, 5.1 + i * 0.8], { bevel: 0 });
    b.box(p.light, [13.35, 0.7, 1.7], [13.5, 1.15, 3.5], { bevel: 0, glow: true });
    // The tail: honeycomb dark inside a ring that breathes.
    b.box(p.accent, [2, 0.45, 0.04], [12, 1.45, 0.2], { bevel: 0 });
    b.move("throb", [7, 0.95, 0.1], (ring) => {
      for (const y of [0.3, 1.4]) ring.box(p.light, [2.2, y, 0.05], [11.8, y + 0.2, 0.14], { bevel: 0, glow: true });
    });
    for (let i = 0; i < 8; i++) b.box(p.accent, [2 + i * 1.3, 1.7, 0.6], [2.9 + i * 1.3, 1.8, 1.7], { bevel: 0 });
    // The lid.
    const lid = leaning(b, [1.5, 4.05], 0.16);
    lid(p.accent, [2, -0.2], [12, 0.5], -0.55, -0.1);
    lid(p.body, [0.15, 0.3], [13.85, 7.4], -0.5, -0.1);
    lid(p.accent, [0.25, 0.4], [13.75, 7.3], -0.12, 0);
    lid(p.light, [0.7, 1.1], [13.3, 6.95], -0.02, 0.05);
    // A game: a planet over dark hills.
    lid(p.accent, [0.7, 1.1], [13.3, 2.6], 0.04, 0.08);
    lid(p.accent, [2, 2.5], [5.2, 3.7], 0.04, 0.08);
    lid(p.accent, [9.4, 2.5], [12, 4.3], 0.04, 0.08);
    lid(p.white, [6.6, 4.3], [8.2, 5.9], 0.04, 0.08);
    lid(p.body, [5.2, 2.8], [8.8, 5.2], -0.6, -0.48);
  },
  voxels(v) {
    v.paint("b", [1, 12], [0, 2], [0, 1]).paint("l", [2, 11], 0, 0);
    v.paint("b", [0, 13], [3, 12], 0).paint("a", [1, 12], [4, 11], 0);
    v.paint("l", [1, 12], [5, 8], 0, (x, y) => (x + y) % 2 === 0);
    v.paint("b", [5, 8], [10, 11], 0);
    v.paint("l", [1, 12], 12, 0, (x) => x < 5 || x > 8);
    v.paint("b", [0, 13], [2, 3], [1, 8]);
    v.paint("a", [1, 12], 3, [2, 7]).paint("l", [2, 11], 3, [4, 6]);
    v.paint("a", [3, 4], 3, 4).paint("a", [9, 10], 3, [4, 5]);
  },
});
