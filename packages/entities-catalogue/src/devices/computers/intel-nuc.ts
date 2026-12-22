import { lamp, product, rounded } from "../../product.ts";

/** A squat square block of grey metal under a glossy black lid, its front all sockets. */
export const intelNuc = product({
  name: "Intel NUC",
  size: { width: 7, depth: 7, height: 4 },
  colours: { body: "#a3a9b1", accent: "#17181c", light: "#3da5ff" },
  iconSlots: [{ name: "top", face: "top", u: 1, v: 1, width: 5, height: 5 }],
  draw(b, p) {
    b.slab(p.accent, rounded([0.5, 0.5], [6.5, 6.5], 0.6), 0, 0.3, "y");
    b.slab(p.body, rounded([0.12, 0.12], [6.88, 6.88], 0.7), 0.25, 3.35, "y");
    b.slab(p.accent, rounded([0.03, 0.03], [6.97, 6.97], 0.75), 3.3, 3.98, "y");
    // The front: two USB sockets, one yellow for charging, a headphone jack and the power button.
    b.box(p.accent, [0.8, 0.75, 6.8], [6.2, 2.8, 6.93], { bevel: 0.1 });
    b.box(p.light, [1.1, 1.3, 6.9], [2.2, 2.1, 6.97], { bevel: 0 });
    b.box(p.amber, [2.6, 1.3, 6.9], [3.7, 2.1, 6.97], { bevel: 0 });
    b.cylinder(p.metal, [4.25, 1.7, 6.93], 0.24, 0.1, { axis: "z" });
    b.cylinder(p.metal, [5.35, 1.75, 6.92], 0.6, 0.1, { axis: "z" });
    lamp(b, p.light, [5.1, 1.5, 6.92], [5.6, 2, 6.99], 2.4);
    // Vents down both sides.
    for (const [x0, x1] of [
      [0.02, 0.2],
      [6.8, 6.98],
    ] as const)
      for (let i = 0; i < 6; i++) b.box(p.accent, [x0, 0.9, 1.3 + i * 0.75], [x1, 2.7, 1.65 + i * 0.75], { bevel: 0 });
    // Behind: a grille over a row of ports.
    b.box(p.accent, [1, 2.2, 0.02], [6, 2.9, 0.2], { bevel: 0 });
    for (const x of [1, 2.3, 3.6, 4.9]) b.box(p.accent, [x, 0.8, 0.02], [x + 1, 1.7, 0.2], { bevel: 0 });
  },
  voxels(v) {
    v.paint("b", [0, 6], [0, 6], [0, 2]).paint("a", [0, 6], [0, 6], 3);
    v.paint("l", 1, 6, 1).paint("a", 3, 6, 1).paint("l", 5, 6, 1);
    v.paint("a", 6, [1, 5], 1, (_, y) => y % 2 === 1);
    v.paint("a", [1, 5], 0, 1, (x) => x % 2 === 1);
  },
});
