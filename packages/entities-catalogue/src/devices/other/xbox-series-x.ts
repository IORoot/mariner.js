import { product, rounded } from "../../product.ts";

/** A plain black tower, green showing through the round holes in its top. */
export const xboxSeriesX = product({
  name: "Xbox Series X",
  size: { width: 6, depth: 6, height: 11 },
  colours: { body: "#2b2d30", accent: "#b0f06a", light: "#ffffff" },
  iconSlots: [{ name: "front", face: "front", u: 1, v: 4, width: 4, height: 4 }],
  draw(b, p) {
    b.cylinder(p.dark, [3, 0.15, 3], 2.4, 0.3);
    b.slab(p.body, rounded([0.05, 0.05], [5.95, 5.92], 0.3), 0.25, 10.8, "y");
    // The top: a dished grille, its holes lit from below.
    b.move(
      "throb",
      [3, 10.8, 3],
      (glow) => {
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 4; j++)
            glow.cylinder(p.accent, [0.98 + i * 1.35, 10.86, 0.98 + j * 1.35], 0.5, 0.24, { glow: true });
      },
      { period: 5 },
    );
    // Power button, disc slot, pairing button and USB.
    b.cylinder(p.light, [1, 9.85, 5.93], 0.42, 0.12, { axis: "z", glow: true });
    b.box(p.metal, [0.8, 0.9, 5.85], [1.12, 3.7, 5.98], { bevel: 0 });
    b.box(p.metal, [4.6, 0.9, 5.85], [5, 1.8, 5.98], { bevel: 0.05 });
    b.cylinder(p.metal, [4.8, 2.5, 5.93], 0.25, 0.12, { axis: "z" });
    // Behind: vents over a row of ports.
    for (let i = 0; i < 4; i++) b.box(p.metal, [1, 5.2 + i * 1.1, 0.01], [5, 5.7 + i * 1.1, 0.12], { bevel: 0 });
    for (let i = 0; i < 3; i++) b.box(p.metal, [1 + i * 1.45, 1.4, 0.01], [2 + i * 1.45, 2.1, 0.12], { bevel: 0 });
  },
  voxels(v) {
    v.paint("b", [0, 5], [0, 5], [0, 10]);
    v.paint("a", [1, 4], [1, 4], 10, (x, y) => (x + y) % 2 === 0);
    v.paint("l", 0, 5, 9).paint("l", 0, 5, [1, 2]).paint("l", 4, 5, 1);
    v.paint("l", [1, 4], 0, [5, 7], (_x, _y, z) => z !== 6);
  },
});
