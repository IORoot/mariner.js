import { product, rounded } from "../../product.ts";

/** Standing on its closed band: the crown at its side, and the three activity rings on its face. */
export const appleWatch = product({
  name: "Apple Watch",
  size: { width: 6, depth: 6, height: 10 },
  colours: { body: "#2a7fd4", accent: "#121214", light: "#e4e5e8" },
  iconSlots: [{ name: "face", face: "front", u: 1, v: 3, width: 4, height: 4 }],
  draw(b, p) {
    // The band, all but closed: its ends meet behind the case.
    const loop = (rz: number, ry: number) =>
      Array.from({ length: 33 }, (_, i): [number, number] => {
        const angle = 0.05 + (i / 32) * (Math.PI * 2 - 0.1);
        return [2.7 + Math.cos(angle) * rz, 5 + Math.sin(angle) * ry];
      });
    b.slab(p.body, [...loop(2.65, 4.98), ...loop(2.15, 4.4).reverse()], 1.05, 4.75, "x");
    b.slab(p.light, rounded([0.2, 1.7], [5.6, 8.3], 1.5), 4.1, 5.5, "z");
    b.slab(p.accent, rounded([0.42, 1.92], [5.38, 8.08], 1.3), 5.48, 5.8, "z");
    // The crown, with its red ring, and the side button.
    b.cylinder(p.light, [5.75, 6.4, 4.8], 0.6, 0.4, { axis: "x" });
    b.cylinder(p.red, [5.95, 6.4, 4.8], 0.36, 0.08, { axis: "x" });
    b.box(p.light, [5.5, 3.2, 4.5], [5.8, 4.8, 5.1], { bevel: 0.1 });
    for (const [i, colour] of [p.red, p.green, p.blue].entries())
      b.ring(colour, [2.9, 4.6, 5.84], 1.85 - i * 0.56, 0.19, { axis: "z", glow: true });
    // The time, and a bright head going round the outer ring.
    b.box(p.white, [1.7, 7.05, 5.78], [2.7, 7.5, 5.88], { bevel: 0 });
    b.box(p.white, [3.1, 7.05, 5.78], [4.1, 7.5, 5.88], { bevel: 0 });
    b.move("roll", [2.9, 4.6, 5.86], (head) => head.ball(p.white, [2.9, 6.45, 5.8], 0.17, { glow: true }), {
      period: 4,
    });
  },
  voxels(v) {
    v.paint("b", [1, 4], [0, 4], [0, 9], (_, y, z) => (y === 0 ? z > 0 && z < 9 : z === 0 || z === 9));
    v.paint("b", [1, 4], 4, [1, 8]);
    v.paint("l", [0, 5], [4, 5], [2, 7]).paint("a", [0, 5], 5, [2, 7], (x, _, z) => x > 0 && x < 5 && z > 1);
    // At this size rings turn to noise, so it shows two hands instead.
    v.paint("l", 2, 5, [4, 6]).paint("l", 3, 5, 4);
    v.paint("a", 5, 4, 6);
  },
});
