import { lamp, product } from "../../product.ts";

/** The Learning Thermostat on its stand: a steel ring round a dark dial, heating to 21 degrees. */
export const nestThermostat = product({
  name: "Nest Thermostat",
  size: { width: 7, depth: 3, height: 8 },
  colours: { body: "#cfd2d6", accent: "#17191d", light: "#ff8a1f" },
  iconSlots: [{ name: "dial", face: "front", u: 2, v: 3, width: 3, height: 3 }],
  draw(b, p) {
    const [x, y] = [3.5, 4.5];
    // The stand: a foot, and a neck up its back.
    b.box(p.body, [1.4, 0.02, 0.2], [5.6, 0.45, 2.95], { bevel: 0.15 });
    b.box(p.body, [2.6, 0.3, 0.1], [4.4, 5, 0.8], { bevel: 0.1 });
    b.cylinder(p.accent, [x, y, 0.95], 2.9, 0.5, { axis: "z" });
    b.cylinder(p.body, [x, y, 1.9], 3.45, 1.5, { axis: "z" });
    b.cylinder(p.accent, [x, y, 2.68], 2.95, 0.16, { axis: "z" });
    // Ticks round the top of the dial: lit as far as it has warmed.
    for (let i = 0; i <= 10; i++) {
      const angle = Math.PI * (1.17 - (i / 10) * 1.34);
      const at = (radius: number) => [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, 2.8] as const;
      b.beam(i < 7 ? p.light : p.metal, at(1.95), at(2.6), 0.26);
    }
    // "21", in thick strokes.
    const stroke = (left: number, bottom: number, width: number, height: number) =>
      b.box(p.white, [x + left, y + bottom, 2.72], [x + left + width, y + bottom + height, 2.88], { bevel: 0 });
    for (const rise of [-1, -0.14, 0.72]) stroke(-1.15, rise, 1.2, 0.3);
    stroke(-0.25, 0, 0.3, 0.9);
    stroke(-1.15, -0.9, 0.3, 0.9);
    stroke(0.55, -1, 0.34, 2.02);
    lamp(b, p.light, [x - 0.25, y - 2.3, 2.7], [x + 0.25, y - 1.8, 2.9], 2);
  },
  voxels(v) {
    const disc = (reach: number) => (x: number, _: number, z: number) => (x - 3) ** 2 + (z - 4) ** 2 <= reach;
    v.paint("b", [2, 4], [0, 2], 0).paint("b", [2, 4], 0, [0, 4]);
    v.paint("b", [0, 6], [1, 2], [1, 7], disc(11));
    v.paint("a", [1, 5], 2, [2, 6], disc(6));
    v.paint("l", [1, 5], 2, [3, 6], (x, y, z) => disc(6)(x, y, z) && (x === 1 || x === 5 || z === 6));
  },
});
