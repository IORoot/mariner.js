import { feet, lamp, product, rounded } from "../../product.ts";

/** A DiskStation: a black box of four upright drive trays, a light over each. */
export const synologyNas = product({
  name: "Synology NAS",
  size: { width: 9, depth: 9, height: 8 },
  colours: { body: "#2b2d30", accent: "#bfc4cb", light: "#3fdc7c" },
  iconSlots: [{ name: "top", face: "top", u: 2, v: 2, width: 5, height: 5 }],
  draw(b, p) {
    feet(b, p.dark, 0.6, 0.8, 8.4, 8);
    b.slab(p.body, rounded([0.05, 0.3], [8.95, 8], 0.55), 0.3, 8.55, "z");
    // The trays stand out from a pale surround, so that their edges show.
    b.box(p.accent, [0.45, 0.8, 8.5], [7.35, 6.6, 8.66], { bevel: 0 });
    for (let i = 0; i < 4; i++) {
      const x = 0.65 + i * 1.68;
      b.box(p.body, [x, 1, 8.6], [x + 1.46, 6.4, 8.86], { bevel: 0.1 });
      b.box(p.accent, [x + 0.5, 1.5, 8.82], [x + 0.96, 4.9, 8.94], { bevel: 0.05 });
      lamp(b, p.light, [x + 0.48, 6.95, 8.5], [x + 0.98, 7.4, 8.7], 1.1 + i * 0.45);
    }
    // The column at the right: power button, status and a USB port.
    b.cylinder(p.accent, [8.15, 5.9, 8.62], 0.42, 0.2, { axis: "z" });
    b.box(p.light, [7.92, 4.5, 8.5], [8.38, 4.95, 8.7], { bevel: 0, glow: true });
    b.box(p.accent, [7.9, 1.3, 8.5], [8.4, 2.7, 8.66], { bevel: 0.05 });
    // Air slots down the side, and two fans behind.
    for (let i = 0; i < 4; i++) b.box(p.accent, [8.9, 2 + i * 1.1, 2], [8.99, 2.4 + i * 1.1, 6.8], { bevel: 0 });
    for (const x of [2.5, 6.5]) {
      b.cylinder(p.accent, [x, 5, 0.25], 1.7, 0.2, { axis: "z" });
      b.move("roll", [x, 5, 0.15], (fan) => {
        for (const [dx, dy] of [
          [1.3, 0],
          [0, 1.3],
        ] as const)
          fan.beam(p.body, [x - dx, 5 - dy, 0.15], [x + dx, 5 + dy, 0.15], 0.28);
      });
    }
    // Network ports low at one side, power at the other.
    for (const x of [0.8, 1.9]) b.box(p.accent, [x, 1.2, 0.2], [x + 0.8, 2, 0.35], { bevel: 0 });
    b.box(p.accent, [6.6, 1.1, 0.2], [8, 2.4, 0.35], { bevel: 0.1 });
  },
  voxels(v) {
    v.paint("b", [0, 8], [0, 8], [0, 7]);
    v.paint("a", [1, 7], 8, [1, 5], (x) => x % 2 === 1);
    v.paint("l", [1, 7], 8, 6, (x) => x % 2 === 1);
    v.paint("a", 8, [2, 6], [2, 5], (_, _y, z) => z % 2 === 0);
    v.paint("a", [1, 7], 0, [3, 6], (x) => x !== 4).paint("a", [1, 7], 0, 1, (x) => (x < 4 ? x % 2 === 1 : x > 5));
  },
});
