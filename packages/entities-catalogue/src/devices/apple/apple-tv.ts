import { lamp, product, rounded } from "../../product.ts";

/** The small black box, with its aluminium remote beside it. */
export const appleTv = product({
  name: "Apple TV",
  size: { width: 11, depth: 8, height: 3 },
  colours: { body: "#232326", accent: "#d9dadc", light: "#ffffff" },
  iconSlots: [{ name: "top", face: "top", u: 1, v: 1, width: 5, height: 5 }],
  draw(b, p) {
    b.cylinder(p.dark, [3.7, 0.15, 4.2], 3, 0.3);
    b.slab(p.body, rounded([0.05, 0.5], [7.35, 7.8], 1.5), 0.25, 3, "y");
    lamp(b, p.light, [3.45, 0.9, 7.75], [3.95, 1.3, 7.9], 2.4);
    // Behind: power, HDMI and Ethernet.
    for (const [x, width] of [
      [1.8, 0.7],
      [3.1, 1.1],
      [4.8, 0.8],
    ] as const)
      b.box(p.accent, [x, 1, 0.42], [x + width, 1.6, 0.6], { bevel: 0.1 });
    // The remote: its touch ring, five buttons and the long volume one.
    b.slab(p.accent, rounded([8.5, 0.5], [10.95, 7.8], 0.6), 0, 0.7, "y");
    b.cylinder(p.body, [9.72, 0.72, 2.2], 0.95, 0.14);
    b.cylinder(p.accent, [9.72, 0.78, 2.2], 0.45, 0.14);
    for (const [x, z] of [
      [9.2, 3.9],
      [10.25, 3.9],
      [9.2, 4.95],
      [9.2, 6],
    ] as const)
      b.cylinder(p.body, [x, 0.72, z], 0.36, 0.14);
    b.box(p.body, [9.9, 0.66, 4.6], [10.6, 0.79, 6.35], { bevel: 0.3 });
  },
  voxels(v) {
    const corner = (x: number, y: number) => (x === 0 || x === 6) && (y === 1 || y === 7);
    v.paint("b", [0, 6], [1, 7], [0, 2], (x, y) => !corner(x, y)).paint("l", 3, 7, 1);
    v.paint("a", [8, 10], [1, 7], 0)
      .paint("b", 9, 2, 0)
      .paint("b", [8, 10], [4, 6], 0, (x, y) => x !== 9 && y !== 5);
  },
});
