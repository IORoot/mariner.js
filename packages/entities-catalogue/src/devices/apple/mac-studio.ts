import { lamp, product, rounded, vents } from "../../product.ts";

/** Twice a Mac Mini's height: two ports and a card slot in front, and a wall of air holes behind. */
export const macStudio = product({
  name: "Mac Studio",
  size: { width: 10, depth: 10, height: 6 },
  colours: { body: "#d9dadc", accent: "#1d1d1f", light: "#ffffff" },
  iconSlots: [{ name: "top", face: "top", u: 2, v: 2, width: 6, height: 6 }],
  draw(b, p) {
    b.cylinder(p.accent, [5, 0.2, 5], 4.3, 0.4);
    // Air is drawn in through a ring of holes round the base.
    b.slab(p.body, rounded([0.3, 0.3], [9.7, 9.7], 1.5), 0.35, 1, "y");
    vents(b, p.accent, [1.9, 0.5, 9.6], [2.25, 0.85, 9.76], 10, 0.65);
    vents(b, p.accent, [9.6, 0.5, 1.9], [9.76, 0.85, 2.25], 10, 0.65, "z");
    b.slab(p.body, rounded([0.05, 0.05], [9.95, 9.95], 1.6), 1, 6, "y");
    for (const x of [1.9, 3.3]) b.box(p.accent, [x, 2.4, 9.85], [x + 0.95, 2.85, 9.99], { bevel: 0.2 });
    b.box(p.accent, [4.8, 2.45, 9.85], [7, 2.8, 9.99], { bevel: 0.05 });
    b.box(p.accent, [7.6, 2.3, 9.85], [8.3, 2.95, 9.96], { bevel: 0.15 });
    lamp(b, p.light, [7.77, 2.45, 9.9], [8.13, 2.8, 10], 2);
    // Behind: the holes, over the row of ports.
    for (let row = 0; row < 3; row++)
      for (let i = 0; i < 7 - (row % 2); i++)
        b.cylinder(p.accent, [2.15 + (row % 2) * 0.47 + i * 0.95, 5.2 - row * 0.75, 0.06], 0.28, 0.1, { axis: "z" });
    for (const x of [1.9, 2.5, 3.1, 3.7]) b.box(p.accent, [x, 1.7, 0.01], [x + 0.3, 2.6, 0.15], { bevel: 0 });
    for (const x of [4.5, 5.6]) b.box(p.accent, [x, 1.7, 0.01], [x + 0.8, 2.6, 0.15], { bevel: 0 });
    b.cylinder(p.accent, [7.5, 2.15, 0.08], 0.5, 0.14, { axis: "z" });
  },
  voxels(v) {
    const corner = (x: number, y: number) => (x === 0 || x === 9) && (y === 0 || y === 9);
    v.paint("b", [0, 9], [0, 9], [0, 5], (x, y) => !corner(x, y));
    v.paint("a", [2, 8], 9, 0, (x) => x % 2 === 0).paint("a", 9, [1, 8], 0, (_, y) => y % 2 === 0);
    v.paint("a", 1, 9, 2).paint("a", 3, 9, 2).paint("a", [5, 6], 9, 2).paint("l", 8, 9, 2);
    v.paint("a", [2, 7], 0, [3, 4], (x, _, z) => (x + z) % 2 === 0).paint("a", [2, 6], 0, 1, (x) => x !== 4);
  },
});
