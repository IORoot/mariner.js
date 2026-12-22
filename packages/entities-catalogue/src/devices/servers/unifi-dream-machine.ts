import { product, round } from "../../product.ts";

/** The first one: a tall white capsule, a ring of blue light round its shoulder. */
export const unifiDreamMachine = product({
  name: "UniFi Dream Machine",
  size: { width: 7, depth: 7, height: 11 },
  colours: { body: "#f1f2f4", accent: "#9aa1aa", light: "#0a6cff" },
  iconSlots: [{ name: "front", face: "front", u: 2, v: 3, width: 3, height: 3 }],
  draw(b, p) {
    const [x, z] = [3.5, 3.5];
    b.cylinder(p.accent, [x, 0.3, z], 3, 0.6);
    b.cylinder(p.body, [x, 4.6, z], 3.45, 8.2);
    // The light, throbbing in the seam between the case and its cap.
    b.move("throb", [x, 8.95, z], (part) => part.cylinder(p.light, [x, 8.95, z], 3.3, 0.55, { glow: true }));
    b.cylinder(p.body, [x, 9.55, z], 3.4, 0.7);
    b.cylinder(p.body, [x, 10.1, z], 2.95, 0.5);
    b.cylinder(p.body, [x, 10.6, z], 2.2, 0.6);
    b.cylinder(p.accent, [x, 10.92, z], 1.1, 0.14);
    // Behind: a column of network ports over the power inlet.
    b.box(p.accent, [2.3, 0.9, 0.02], [4.7, 6.6, 0.5], { bevel: 0.1 });
    for (let i = 0; i < 5; i++) b.box(p.dark, [2.8, 1.3 + i, 0.01], [4.2, 1.9 + i, 0.1], { bevel: 0 });
  },
  voxels(v) {
    const disc = (inset: number) => (x: number, y: number) => round(x, y, inset, inset, 7 - inset * 2, 7 - inset * 2);
    v.paint("b", [0, 6], [0, 6], [0, 9], disc(0));
    v.paint("l", [0, 6], [0, 6], 8, disc(0));
    v.paint("b", [1, 5], [1, 5], 10, disc(1)).paint("a", 3, 3, 10);
    v.paint("a", 3, 0, [1, 5], (_x, _y, z) => z % 2 === 1);
  },
});
