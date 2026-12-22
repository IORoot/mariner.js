import { lamp, product, rounded, vents } from "../../product.ts";

/** Silver and wide: a black border the same all round, on a foot bent from one plate. */
export const studioDisplay = product({
  name: "Studio Display",
  size: { width: 17, depth: 5, height: 14 },
  colours: { body: "#d5d7da", accent: "#17171a", light: "#c9a2f2" },
  iconSlots: [{ name: "screen", face: "front", inset: 2, u: 6, v: 6, width: 5, height: 5 }],
  draw(b, p) {
    b.slab(p.body, rounded([5.2, 0.4], [11.8, 4.95], 0.3), 0, 0.4, "y");
    b.box(p.body, [5.5, 0.2, 0.4], [11.5, 7.6, 0.9], { bevel: 0.1 });
    b.box(p.body, [6, 6.4, 0.7], [11, 8, 2.1], { bevel: 0.15 });
    b.slab(p.body, rounded([0.03, 3], [16.97, 13.98], 0.5), 1.9, 2.75, "z");
    b.slab(p.accent, rounded([0.15, 3.12], [16.85, 13.86], 0.42), 2.73, 2.87, "z");
    b.box(p.light, [0.75, 3.75, 2.85], [16.25, 13.2, 2.93], { bevel: 0.05 });
    lamp(b, p.green, [8.3, 13.35, 2.86], [8.7, 13.7, 2.95], 3);
    // Its wallpaper: a blue slope against violet.
    b.slab(
      p.blue,
      [
        [0.8, 3.8],
        [10.6, 3.8],
        [7.6, 6.2],
        [4, 9.6],
        [0.8, 11.2],
      ],
      2.91,
      2.95,
      "z",
    );
    b.box(p.white, [0.8, 12.6, 2.92], [16.2, 13.15, 2.97], { bevel: 0 });
    b.box(p.white, [4.6, 4.05, 2.94], [12.4, 5.15, 3], { bevel: 0.3 });
    for (const [i, colour] of [p.blue, p.red, p.green, p.amber, p.accent].entries())
      b.box(colour, [5.05 + i * 1.45, 4.25, 2.98], [5.95 + i * 1.45, 4.95, 3.04], { bevel: 0 });
    // Behind: its ports.
    vents(b, p.accent, [12, 5, 1.85], [12.8, 5.35, 1.95], 3, 1.1);
  },
  voxels(v) {
    v.paint("b", [5, 11], [0, 4], 0).paint("b", [5, 11], 0, [0, 7]).paint("b", [6, 10], 1, [6, 7]);
    v.paint("b", [0, 16], 2, [3, 13]);
    v.paint("a", [0, 16], 2, [3, 13]).paint("l", [1, 15], 2, [4, 12]);
    v.paint("a", [5, 11], 2, 5, (x) => x % 2 === 1);
    v.paint("b", [1, 15], 2, 12);
    // The back stays silver.
    v.paint("b", [0, 16], 1, [3, 13]);
  },
});
