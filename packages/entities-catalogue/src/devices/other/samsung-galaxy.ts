import { lamp, product, rounded } from "../../product.ts";

/** The S Ultra: square-cornered titanium, a big clock on its screen, and its S Pen standing beside it. */
export const samsungGalaxy = product({
  name: "Samsung Galaxy",
  size: { width: 6, depth: 2, height: 11 },
  colours: { body: "#908e98", accent: "#1b1b22", light: "#d3c6ff" },
  iconSlots: [{ name: "screen", face: "front", u: 1, v: 3, width: 3, height: 3 }],
  draw(b, p) {
    b.slab(p.body, rounded([0.03, 0.02], [4.97, 10.98], 0.22), 0.5, 1.72, "z");
    b.slab(p.accent, rounded([0.15, 0.14], [4.85, 10.86], 0.15), 1.7, 1.88, "z");
    b.slab(p.light, rounded([0.32, 0.4], [4.68, 10.6], 0.1), 1.86, 1.92, "z");
    b.cylinder(p.accent, [2.5, 10.1, 1.93], 0.25, 0.08, { axis: "z" });
    // The clock, at ten past ten in thick strokes.
    const clock = (x: number, y: number, width: number, height: number) =>
      b.box(p.accent, [x, y, 1.9], [x + width, y + height, 1.98], { bevel: 0 });
    for (const y of [7.85, 8.55]) clock(2.33, y, 0.26, 0.3);
    for (const x of [1.15, 3.35]) {
      clock(x - 0.55, 7.5, 0.3, 1.7);
      for (const [dx, dy, width, height] of [
        [0, 0, 0.3, 1.7],
        [0.65, 0, 0.3, 1.7],
        [0, 0, 0.95, 0.3],
        [0, 1.4, 0.95, 0.3],
      ] as const)
        clock(x + dx, 7.5 + dy, width, height);
    }
    b.box(p.white, [0.7, 5.6, 1.9], [4.3, 6.6, 1.96], { bevel: 0.3 });
    // Round apps along the bottom.
    for (const [i, colour] of [p.green, p.blue, p.amber, p.red].entries())
      b.cylinder(colour, [0.95 + i * 1.03, 1.3, 1.93], 0.4, 0.1, { axis: "z" });
    // Behind: lenses each standing alone on the bare back.
    for (const y of [9.7, 8.2, 6.7]) {
      b.cylinder(p.metal, [4, y, 0.42], 0.62, 0.3, { axis: "z" });
      b.cylinder(p.accent, [4, y, 0.35], 0.46, 0.34, { axis: "z" });
    }
    for (const y of [9.3, 7.9]) b.cylinder(p.accent, [2.7, y, 0.45], 0.36, 0.2, { axis: "z" });
    b.cylinder(p.white, [2.7, 6.9, 0.45], 0.25, 0.2, { axis: "z" });
    // The S Pen, its button lit.
    b.cylinder(p.accent, [5.6, 5.1, 1.3], 0.36, 7.4);
    b.cylinder(p.body, [5.6, 9.1, 1.3], 0.36, 0.7);
    b.cylinder(p.body, [5.6, 1.1, 1.3], 0.24, 0.8);
    b.cylinder(p.accent, [5.6, 0.36, 1.3], 0.12, 0.7);
    lamp(b, p.light, [5.45, 7, 1.6], [5.75, 7.8, 1.72], 3);
  },
  voxels(v) {
    v.paint("b", [0, 4], [0, 1], [0, 10]);
    v.paint("l", [1, 3], 1, [1, 9]).paint("a", 2, 1, 9);
    // A clock across the screen, and the dock.
    v.paint("a", [1, 3], 1, [6, 7]).paint("a", [1, 3], 1, 1, (x) => x !== 2);
    v.paint("a", 5, 1, [0, 8]);
    v.paint("a", 3, 0, [5, 9], (_x, _y, z) => z % 2 === 1).paint("a", 1, 0, 8);
  },
});
