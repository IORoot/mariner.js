import { product } from "../../product.ts";

/** The outline of its glass, `inset` in from the frame: a mask with a dip for the nose. */
const mask = (inset: number) =>
  Array.from({ length: 48 }, (_, i): [number, number] => {
    const angle = (i / 48) * Math.PI * 2;
    const bend = (value: number) => Math.sign(value) * Math.abs(value) ** 0.62;
    const x = 5 + bend(Math.cos(angle)) * (4.95 - inset);
    const y = 3 + bend(Math.sin(angle)) * (2.95 - inset * 0.75);
    return [x, y < 3 ? y + 1.7 * Math.exp(-(((x - 5) / 1.25) ** 2)) * (1 - inset * 0.2) : y];
  });

/** A ski mask of dark glass in an aluminium frame, on a wide knitted band. */
export const visionPro = product({
  name: "Vision Pro",
  size: { width: 10, depth: 9, height: 6 },
  colours: { body: "#cfd2d7", accent: "#17181d", light: "#9cc4ff" },
  iconSlots: [{ name: "glass", face: "front", u: 3, v: 2, width: 4, height: 3 }],
  draw(b, p) {
    // The band, round the back of the head, ribbed.
    const half = (rx: number, rz: number) =>
      Array.from({ length: 25 }, (_, i): [number, number] => {
        const angle = Math.PI + (i / 24) * Math.PI;
        return [5 + Math.cos(angle) * rx, 5.4 + Math.sin(angle) * rz];
      });
    const band = [...half(4.5, 5.35), ...half(3.9, 4.75).reverse()];
    b.slab(p.body, band, 1.6, 4.6, "y");
    for (const y of [2.25, 3.05, 3.85]) {
      const rib = [...half(4.56, 5.38), ...half(3.84, 4.69).reverse()];
      b.slab(p.metal, rib, y, y + 0.18, "y");
    }
    // The cushion, the frame, and the glass bulging out of it.
    b.slab(p.dark, mask(0.6), 4.7, 5.5, "z");
    b.slab(p.body, mask(0), 5.45, 7.1, "z");
    b.slab(p.accent, mask(0.32), 7.05, 7.9, "z");
    b.slab(p.accent, mask(0.75), 7.85, 8.5, "z");
    b.slab(p.accent, mask(1.4), 8.45, 8.9, "z");
    // The eyes it shows the room.
    b.move(
      "throb",
      [5, 3.5, 8.92],
      (eyes) => {
        for (const x of [3.3, 6.7])
          eyes.box(p.light, [x - 0.75, 3.15, 8.85], [x + 0.75, 3.8, 8.97], { glow: true, bevel: 0.3 });
      },
      { period: 3 },
    );
    // The crown and the button on top.
    b.cylinder(p.metal, [7.6, 5.85, 6.3], 0.4, 0.28);
    b.box(p.metal, [1.8, 5.7, 6], [3, 5.95, 6.6], { bevel: 0.1 });
  },
  voxels(v) {
    v.paint("b", [0, 9], [0, 5], [2, 3], (x, y) => x === 0 || x === 9 || y === 0);
    v.paint("b", [0, 9], [6, 7], [0, 5], (x, _, z) => !((x === 0 || x === 9) && (z === 0 || z === 5)));
    v.paint("a", [1, 8], 8, [0, 5], (x, _, z) => !((x === 1 || x === 8) && (z === 0 || z === 5)));
    v.paint(".", [4, 5], [6, 8], [0, 1]);
    v.paint("l", 3, 8, 3).paint("l", 6, 8, 3);
  },
});
