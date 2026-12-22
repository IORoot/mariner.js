import { product, rounded } from "../../product.ts";

/** The case open, and both earbuds rising out of it. */
export const airpods = product({
  name: "AirPods Pro",
  size: { width: 8, depth: 5, height: 9 },
  colours: { body: "#f5f5f7", accent: "#35363a", light: "#4fd06b" },
  iconSlots: [{ name: "case", face: "front", u: 2, v: 0, width: 4, height: 3 }],
  draw(b, p) {
    // The case, softened towards the front.
    b.slab(p.body, rounded([0.05, 0.02], [7.95, 4.9], 1.9), 1, 4.5, "z");
    b.slab(p.body, rounded([0.35, 0.3], [7.65, 4.6], 1.7), 4.45, 4.93, "z");
    b.slab(p.accent, rounded([1.6, 1.4], [6.4, 4.1], 1.2), 4.8, 4.93, "y");
    b.box(p.accent, [3.65, 3.3, 4.85], [4.35, 3.9, 4.97], { bevel: 0.2 });
    b.move("blink", [4, 3.6, 4.95], (lit) => lit.box(p.light, [3.8, 3.43, 4.9], [4.2, 3.77, 5], { glow: true }), {
      period: 2,
    });
    // The lid, stood open behind.
    b.cylinder(p.metal, [4, 4.9, 0.95], 0.25, 2.4, { axis: "x" });
    b.slab(p.body, rounded([0.05, 4.95], [7.95, 8.2], 1.55), 0.05, 1, "z");
    b.slab(p.accent, rounded([0.6, 5.4], [7.4, 7.75], 1.1), 0.95, 1.08, "z");
    b.move(
      "bob",
      [4, 7, 2.9],
      (pair) => {
        for (const side of [-1, 1]) {
          const x = 4 + side * 1.75;
          pair.cylinder(p.body, [x, 5.7, 2.9], 0.48, 2.6);
          pair.ball(p.body, [x, 7.5, 2.9], 1.1);
          pair.cylinder(p.dark, [x + side * 0.1, 7.6, 3.9], 0.42, 0.3, { axis: "z" });
          pair.cylinder(p.dark, [x, 5.6, 3.36], 0.16, 0.1, { axis: "z" });
        }
      },
      { period: 3 },
    );
  },
  voxels(v) {
    v.paint("b", [0, 7], [0, 4], [0, 4], (x, _, z) => !((x === 0 || x === 7) && z === 0));
    v.paint("a", [1, 6], [2, 3], 4).paint("l", 4, 4, 3);
    v.paint("b", [0, 7], [0, 1], [5, 8]).paint("a", [1, 6], 1, [5, 7]);
    for (const x of [2, 5]) v.paint("b", x, 3, [4, 8]).paint("b", x, 4, [7, 8]);
  },
});
