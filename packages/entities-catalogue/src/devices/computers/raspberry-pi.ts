import { lamp, product, rounded } from "../../product.ts";

/** A Pi 5: the bare green board, its pins along the back and three tall sockets at the right. */
export const raspberryPi = product({
  name: "Raspberry Pi",
  size: { width: 8, depth: 6, height: 3 },
  // The light role is its bright metal: the sockets and the chip's lid.
  colours: { body: "#2f9e50", accent: "#17191c", light: "#dde1e5" },
  iconSlots: [{ name: "chip", face: "top", u: 2, v: 2, width: 2, height: 2, inset: 2 }],
  draw(b, p) {
    for (const x of [0.6, 5]) for (const z of [0.6, 5.4]) b.cylinder(p.metal, [x, 0.25, z], 0.25, 0.5);
    b.slab(p.body, rounded([0.05, 0.05], [7.75, 5.95], 0.5), 0.35, 0.68, "y");
    // The chip, and memory beside it.
    b.box(p.light, [1.85, 0.6, 1.85], [4.15, 0.97, 4.15], { bevel: 0.08 });
    b.box(p.accent, [4.45, 0.6, 2.2], [5.3, 0.9, 3.8], { bevel: 0.03 });
    b.box(p.accent, [0.5, 0.6, 1.9], [1.3, 0.85, 2.8], { bevel: 0.03 });
    // The pins.
    b.box(p.accent, [0.5, 0.6, 0.25], [5.3, 1.05, 1.2], { bevel: 0.03 });
    for (let i = 0; i < 7; i++)
      for (const z of [0.35, 0.8])
        b.box(p.amber, [0.68 + i * 0.66, 1, z], [0.98 + i * 0.66, 1.7, z + 0.28], { bevel: 0 });
    // Two pairs of USB, one pair blue inside, then Ethernet.
    for (const [z, inside] of [
      [0.25, p.blue],
      [2.15, p.accent],
    ] as const) {
      b.box(p.light, [5.65, 0.5, z], [7.92, 2.98, z + 1.65], { bevel: 0.05 });
      for (const y of [0.75, 1.9]) b.box(inside, [7.85, y, z + 0.25], [7.98, y + 0.8, z + 1.4], { bevel: 0 });
    }
    b.box(p.light, [5.45, 0.5, 4.05], [7.92, 2.6, 5.8], { bevel: 0.05 });
    b.box(p.accent, [7.85, 0.8, 4.35], [7.98, 1.9, 5.5], { bevel: 0 });
    b.box(p.amber, [7.85, 2.05, 4.35], [7.98, 2.35, 4.75], { bevel: 0 });
    lamp(b, p.green, [7.85, 2.05, 5.1], [7.99, 2.35, 5.5], 0.9);
    // Power and two screens along the front, the power lamp at the corner.
    for (const x of [1, 2.35, 3.7]) {
      b.box(p.light, [x, 0.55, 5.1], [x + 1, 1.1, 5.97], { bevel: 0.05 });
      b.box(p.accent, [x + 0.17, 0.68, 5.9], [x + 0.83, 0.97, 5.99], { bevel: 0 });
    }
    b.box(p.accent, [0.2, 0.6, 3.6], [0.9, 0.78, 4.4], { bevel: 0 });
    lamp(b, p.red, [0.35, 0.7, 3.8], [0.75, 0.95, 4.2], 2);
  },
  voxels(v) {
    v.paint("b", [0, 7], [0, 5], 0);
    v.paint("l", [2, 3], [2, 3], 0).paint("a", 0, 3, 0);
    v.paint("a", [0, 4], 0, 1);
    v.paint("l", [6, 7], [0, 1], [0, 2])
      .paint("l", [6, 7], [3, 5], [0, 1])
      .paint("a", 7, 4, 1)
      .paint("a", 7, [0, 1], 1);
    v.paint("l", [1, 4], 5, 0, (x) => x % 2 === 1);
  },
});
