import { lamp, product, rounded } from "../../product.ts";

/** The 2024 one: a small, tall block of aluminium with round corners, on a round black foot. */
export const macMini = product({
  name: "Mac Mini",
  size: { width: 8, depth: 8, height: 3 },
  colours: { body: "#d9dadc", accent: "#1d1d1f", light: "#ffffff" },
  iconSlots: [{ name: "top", face: "top", u: 1, v: 1, width: 6, height: 6 }],
  draw(b, p) {
    b.cylinder(p.accent, [4, 0.2, 4], 3.3, 0.4);
    b.slab(p.body, rounded([0.05, 0.05], [7.95, 7.95], 1.7), 0.35, 3, "y");
    // Two USB-C ports, a headphone jack and the power light.
    for (const x of [1.9, 3.2]) b.box(p.accent, [x, 1.4, 7.85], [x + 0.9, 1.75, 7.99], { bevel: 0.17 });
    b.cylinder(p.accent, [5.1, 1.58, 7.92], 0.2, 0.14, { axis: "z" });
    // White on silver doesn't show, so the light sits in a dark surround.
    b.box(p.accent, [5.85, 1.38, 7.85], [6.35, 1.78, 7.96], { bevel: 0.1 });
    lamp(b, p.light, [5.97, 1.46, 7.9], [6.23, 1.7, 8], 2);
    // Behind: power, Ethernet, HDMI and three Thunderbolt ports.
    b.box(p.accent, [5.6, 1.2, 0.01], [6.4, 2, 0.15], { bevel: 0.2 });
    b.box(p.accent, [4.6, 1.25, 0.01], [5.3, 1.95, 0.15], { bevel: 0 });
    b.box(p.accent, [3.5, 1.4, 0.01], [4.3, 1.8, 0.15], { bevel: 0.05 });
    for (const x of [1.7, 2.3, 2.9]) b.box(p.accent, [x, 1.2, 0.01], [x + 0.3, 2, 0.15], { bevel: 0.14 });
  },
  voxels(v) {
    const corner = (x: number, y: number) => (x === 0 || x === 7) && (y === 0 || y === 7);
    v.paint("b", [0, 7], [0, 7], [0, 2], (x, y) => !corner(x, y));
    v.paint("a", [1, 3], 7, 1, (x) => x !== 2).paint("l", 6, 7, 1);
    v.paint("a", [2, 6], 0, 1, (x) => x !== 3);
  },
});
