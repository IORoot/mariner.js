import { lamp, product } from "../../product.ts";

/** A black two-unit chassis with twelve big drives lying in its face, a red tab on each. */
export const supermicroServer = product({
  name: "Supermicro server",
  size: { width: 14, depth: 13, height: 4 },
  colours: { body: "#33363c", accent: "#c3c7cd", light: "#e0283c" },
  iconSlots: [{ name: "top", face: "top", u: 3, v: 3, width: 8, height: 7 }],
  draw(b, p) {
    b.box(p.body, [0.4, 0.1, 0.25], [13.6, 3.94, 12.2], { bevel: 0.05 });
    // The lid's seam and two thumb catches.
    b.box(p.accent, [0.5, 3.9, 10], [13.5, 3.98, 10.2], { bevel: 0 });
    for (const x of [2, 10.4]) b.box(p.accent, [x, 3.88, 10.7], [x + 1.6, 4, 11.4], { bevel: 0.1 });
    b.box(p.body, [0.02, 0.02, 12.1], [13.98, 3.98, 12.55], { bevel: 0.1 });
    for (let row = 0; row < 3; row++)
      for (let i = 0; i < 4; i++) {
        const [x, y] = [0.5 + i * 2.95, 0.3 + row * 1.2];
        b.box(p.accent, [x, y, 12.5], [x + 2.6, y + 0.9, 12.8], { bevel: 0.06 });
        b.box(p.light, [x + 0.12, y + 0.15, 12.75], [x + 0.6, y + 0.75, 12.92], { bevel: 0.04 });
        b.box(p.body, [x + 0.95, y + 0.26, 12.75], [x + 2.4, y + 0.64, 12.86], { bevel: 0 });
      }
    // The strip of lights and buttons on its right ear.
    b.cylinder(p.accent, [12.95, 3.2, 12.6], 0.38, 0.25, { axis: "z" });
    for (const [i, colour] of [p.green, p.blue, p.amber].entries())
      lamp(b, colour, [12.7, 0.5 + i * 0.7, 12.5], [13.2, 0.9 + i * 0.7, 12.75], 1.4 + i * 0.7);
    for (const y of [1, 2.4]) b.box(p.accent, [13.55, y, 1.5], [13.7, y + 0.35, 11], { bevel: 0 });
    // Behind: a power supply at each side, and slots standing upright.
    for (const x of [0.8, 11.2]) {
      b.box(p.accent, [x, 0.4, 0.08], [x + 2, 3.5, 0.4], { bevel: 0.08 });
      b.cylinder(p.body, [x + 1, 2.3, 0.08], 0.75, 0.14, { axis: "z" });
    }
    for (let i = 0; i < 7; i++) b.box(p.accent, [3.5 + i * 1.05, 0.7, 0.15], [4 + i * 1.05, 3.3, 0.4], { bevel: 0 });
  },
  voxels(v) {
    v.paint("b", [0, 13], [0, 12], [0, 3]);
    // Trays lying two high, a red tab at the left of each.
    for (const z of [0, 2]) {
      v.paint("a", [0, 11], 12, z, (x) => x % 4 !== 3);
      v.paint("l", [0, 11], 12, z, (x) => x % 4 === 0);
    }
    v.paint("a", 13, 12, 2);
    v.paint("a", [0, 13], 9, 3);
    v.paint("a", [1, 2], 0, [1, 2]).paint("a", [11, 12], 0, [1, 2]);
    v.paint("a", [4, 9], 0, [1, 2], (x) => x % 2 === 0);
  },
});
