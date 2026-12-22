import { lamp, product, rounded } from "../../product.ts";

/** Seen from behind, since the camera bar across its back is what tells a Pixel from other phones. */
export const googlePixel = product({
  name: "Google Pixel",
  size: { width: 5, depth: 2, height: 10 },
  colours: { body: "#b7d6bd", accent: "#1c1f1e", light: "#f3f6ee" },
  iconSlots: [{ name: "back", face: "front", u: 1, v: 2, width: 3, height: 3 }],
  draw(b, p) {
    b.slab(p.body, rounded([0.03, 0.02], [4.97, 9.98], 1), 0.25, 1.5, "z");
    // The camera bar: a metal lozenge standing proud, its lenses behind one dark glass.
    b.slab(p.light, rounded([0.2, 6.9], [4.8, 8.9], 0.98), 1.45, 1.8, "z");
    b.slab(p.accent, rounded([0.45, 7.15], [4.55, 8.65], 0.74), 1.75, 1.9, "z");
    for (const x of [1.25, 2.4]) {
      b.cylinder(p.metal, [x, 7.9, 1.9], 0.5, 0.1, { axis: "z" });
      b.cylinder(p.accent, [x, 7.9, 1.93], 0.32, 0.12, { axis: "z" });
    }
    lamp(b, p.light, [3.55, 7.65, 1.85], [4.05, 8.15, 1.97], 2.4);
    // Its buttons, on what is the right side from here.
    b.box(p.light, [4.92, 5.4, 0.7], [5, 6.2, 1.05], { bevel: 0 });
    b.box(p.light, [4.92, 3.4, 0.7], [5, 5, 1.05], { bevel: 0 });
    // The screen, on the far side: a search bar and round apps.
    b.slab(p.accent, rounded([0.17, 0.16], [4.83, 9.84], 0.9), 0.12, 0.3, "z");
    b.slab(p.light, rounded([0.4, 0.4], [4.6, 9.6], 0.7), 0.07, 0.14, "z");
    b.cylinder(p.accent, [2.5, 9, 0.07], 0.24, 0.08, { axis: "z" });
    b.box(p.body, [0.8, 0.9, 0.03], [4.2, 1.8, 0.1], { bevel: 0.03 });
    for (const [i, colour] of [p.blue, p.red, p.amber, p.green, p.accent, p.blue].entries())
      b.cylinder(colour, [1.2 + (i % 3) * 1.3, 4.1 - Math.floor(i / 3) * 1.35, 0.07], 0.45, 0.08, { axis: "z" });
  },
  voxels(v) {
    v.paint("b", [0, 4], [0, 1], [0, 9]);
    v.paint("a", [0, 4], 1, [6, 7]).paint("l", 3, 1, 7);
    v.paint("l", [1, 3], 0, [1, 8]).paint("a", 2, 0, 8);
    v.paint("a", [1, 3], 0, [2, 4], (x, _, z) => x !== 2 && z !== 3);
  },
});
