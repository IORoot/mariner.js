import { lamp, product, rounded } from "../../product.ts";

/** The Pro in silver: an even black border, a home screen with widgets, and the Pencil held to its side. */
export const ipad = product({
  name: "iPad Pro",
  size: { width: 10, depth: 2, height: 13 },
  colours: { body: "#d9dadc", accent: "#17171a", light: "#8fc7ff" },
  iconSlots: [{ name: "screen", face: "front", u: 2, v: 4, width: 5, height: 5 }],
  draw(b, p) {
    b.slab(p.body, rounded([0.03, 0.02], [9.1, 12.98], 0.9), 0.5, 1.7, "z");
    b.slab(p.accent, rounded([0.15, 0.14], [8.98, 12.86], 0.8), 1.68, 1.86, "z");
    b.slab(p.light, rounded([0.75, 0.75], [8.38, 12.25], 0.35), 1.84, 1.91, "z");
    lamp(b, p.green, [4.4, 12.4, 1.85], [4.75, 12.7, 1.93], 3);
    // Two widgets, a clock and a calendar, over the apps.
    b.box(p.white, [1.3, 8.9, 1.9], [4.2, 11.7, 1.95], { bevel: 0.35 });
    b.cylinder(p.accent, [2.75, 10.3, 1.95], 1.1, 0.06, { axis: "z" });
    b.beam(p.white, [2.75, 10.3, 1.97], [2.75, 11.05, 1.97], 0.05);
    b.beam(p.white, [2.75, 10.3, 1.97], [3.35, 10.05, 1.97], 0.05);
    b.box(p.white, [4.95, 8.9, 1.9], [7.85, 11.7, 1.95], { bevel: 0.35 });
    b.box(p.red, [4.95, 10.75, 1.93], [7.85, 11.7, 1.98], { bevel: 0.2 });
    b.box(p.accent, [5.8, 9.3, 1.93], [7, 10.3, 1.98], { bevel: 0.1 });
    const apps = [p.green, p.accent, p.amber, p.red, p.amber, p.blue, p.green, p.accent];
    for (const [i, colour] of apps.entries()) {
      const [x, y] = [1.3 + (i % 4) * 1.75, 6.7 - Math.floor(i / 4) * 2];
      b.box(colour, [x, y, 1.9], [x + 1.3, y + 1.3, 1.97], { bevel: 0 });
    }
    b.box(p.white, [1.6, 1.1, 1.9], [7.55, 2.7, 1.95], { bevel: 0.45 });
    for (const [i, colour] of [p.green, p.blue, p.accent, p.red].entries())
      b.box(colour, [1.95 + i * 1.4, 1.4, 1.93], [3 + i * 1.4, 2.4, 1.98], { bevel: 0 });
    // The Pencil, its tip downwards.
    b.cylinder(p.white, [9.5, 6.9, 1.1], 0.38, 8.2);
    b.cylinder(p.white, [9.5, 2.55, 1.1], 0.24, 0.6);
    b.cylinder(p.accent, [9.5, 2.05, 1.1], 0.12, 0.5);
    b.cylinder(p.metal, [9.5, 10.4, 1.1], 0.4, 0.25);
    // Behind: the square camera plate with its two lenses and flash.
    b.slab(p.body, rounded([6, 9.8], [8.8, 12.6], 0.7), 0.25, 0.55, "z");
    for (const [x, y] of [
      [8, 11.8],
      [8, 10.6],
    ] as const) {
      b.cylinder(p.metal, [x, y, 0.2], 0.55, 0.2, { axis: "z" });
      b.cylinder(p.accent, [x, y, 0.12], 0.42, 0.2, { axis: "z" });
    }
    b.cylinder(p.white, [6.75, 11.8, 0.2], 0.28, 0.2, { axis: "z" });
    b.cylinder(p.accent, [6.75, 10.6, 0.2], 0.28, 0.2, { axis: "z" });
  },
  voxels(v) {
    v.paint("b", [0, 8], [0, 1], [0, 12]);
    v.paint("a", [0, 8], 1, [0, 12]).paint("l", [1, 7], 1, [1, 11]);
    // Widgets above, apps in rows, and the Pencil.
    v.paint("a", [2, 3], 1, [8, 9]).paint("a", [5, 6], 1, 9);
    v.paint("a", [2, 6], 1, [2, 6], (x, _, z) => x % 2 === 0 && z % 2 === 0);
    v.paint("b", 9, 1, [3, 10]).paint("a", 9, 1, 2);
    v.paint("a", [6, 7], 0, [9, 11], (x, _, z) => x === 7 && z !== 10);
  },
});
