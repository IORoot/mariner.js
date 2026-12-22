import { product, rounded } from "../../product.ts";
import { keyboard } from "./laptop.ts";

/** Small, chunky and white with big round corners, a blue band round its keys and apps along the shelf. */
export const chromebook = product({
  name: "Chromebook",
  size: { width: 10, depth: 9, height: 7 },
  colours: { body: "#f3f5f7", accent: "#1f74e6", light: "#a5d8ff" },
  iconSlots: [{ name: "screen", face: "front", u: 3, v: 3, width: 4, height: 3, inset: 7 }],
  draw(b, p) {
    b.slab(p.accent, rounded([0.15, 1.05], [9.85, 8.85], 1.5), 0, 0.3, "y");
    b.slab(p.body, rounded([0.05, 0.95], [9.95, 8.95], 1.6), 0.25, 1.15, "y");
    b.slab(p.accent, rounded([0.55, 2.35], [9.45, 6.35], 0.5), 1.1, 1.22, "y");
    keyboard(b, p.body, 1.23, [0.8, 2.55], [9.2, 6.15], 8);
    b.box(p.accent, [3.2, 1.1, 6.65], [6.8, 1.2, 8.5], { bevel: 0.1 });
    b.box(p.body, [3.35, 1.12, 6.8], [6.65, 1.26, 8.35], { bevel: 0.1 });
    // The lid stands straight up, so that its corners can be round.
    b.cylinder(p.accent, [5, 1.25, 1.5], 0.3, 6.6, { axis: "x" });
    b.slab(p.body, rounded([0.05, 1.35], [9.95, 6.98], 1.3), 1.15, 1.8, "z");
    b.slab(p.dark, rounded([0.35, 1.6], [9.65, 6.72], 1.05), 1.78, 1.87, "z");
    b.slab(p.light, rounded([0.75, 1.95], [9.25, 6.4], 0.6), 1.85, 1.91, "z");
    // The shelf and its round apps.
    b.box(p.white, [2, 2.1, 1.88], [8, 3, 1.94], { bevel: 0.03 });
    for (const [i, colour] of [p.red, p.amber, p.green, p.accent].entries())
      b.cylinder(colour, [2.75 + i * 1.5, 2.55, 1.94], 0.34, 0.08, { axis: "z" });
    // The bar of light on the back of the lid.
    b.move("throb", [5, 5.6, 1.1], (bar) => {
      for (const [i, colour] of [p.accent, p.red, p.amber, p.green].entries())
        bar.box(colour, [3.4 + i * 0.8, 5.4, 1.05], [4.2 + i * 0.8, 5.8, 1.2], { bevel: 0, glow: true });
    });
  },
  voxels(v) {
    const corner = (x: number, at: boolean) => (x === 0 || x === 9) && at;
    v.paint("b", [0, 9], [1, 8], 0, (x, y) => !corner(x, y === 8));
    v.paint("a", [1, 8], [2, 5], 0).paint("b", [2, 7], [3, 4], 0, (x, y) => (x + y) % 2 === 0);
    v.paint("a", [4, 5], 7, 0);
    v.paint("b", [0, 9], [0, 1], [1, 6], (x, _, z) => !corner(x, z === 6));
    v.paint("l", [1, 8], 1, [2, 5]);
    v.paint("a", [2, 7], 1, 2, (x) => x % 2 === 0);
  },
});
