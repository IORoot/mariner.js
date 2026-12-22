import { product, round } from "../../product.ts";

/** A drum of white mesh, rounded in at both ends, with colours swirling in the glass on top. */
export const homepod = product({
  name: "HomePod",
  size: { width: 8, depth: 8, height: 9 },
  colours: { body: "#eceef1", accent: "#25262a", light: "#b48cff" },
  iconSlots: [{ name: "front", face: "front", u: 2, v: 3, width: 4, height: 3 }],
  draw(b, p) {
    b.cylinder(p.dark, [4, 0.12, 4], 2.7, 0.24);
    // Straight sides, stepping in at both ends.
    for (const [radius, from, to] of [
      [3.2, 0.2, 8.65],
      [3.62, 0.5, 8.35],
      [3.85, 1, 7.85],
    ] as const)
      b.cylinder(p.body, [4, (from + to) / 2, 4], radius, to - from);
    // The mesh: threads crossing all the way round.
    const around = 16;
    const at = (step: number, y: number) => {
      const angle = (step / around) * Math.PI * 2;
      return [4 + Math.cos(angle) * 3.93, y, 4 + Math.sin(angle) * 3.93] as const;
    };
    for (let tier = 0; tier < 3; tier++)
      for (let step = 0; step < around; step++) {
        const [low, high] = [1.15 + tier * 2.2, 3.35 + tier * 2.2];
        b.beam(p.metal, at(step, low), at(step + 1, high), 0.12);
        b.beam(p.metal, at(step + 1, low), at(step, high), 0.12);
      }
    b.cylinder(p.accent, [4, 8.72, 4], 2.7, 0.2);
    b.move(
      "spin",
      [4, 8.85, 4],
      (glow) => {
        glow.cylinder(p.light, [4, 8.84, 4], 1.5, 0.1, { glow: true });
        glow.cylinder(p.blue, [3.3, 8.9, 3.7], 0.75, 0.1, { glow: true });
        glow.cylinder(p.red, [4.6, 8.92, 4.5], 0.65, 0.1, { glow: true });
      },
      { period: 5 },
    );
  },
  voxels(v) {
    v.paint("b", [0, 7], [0, 7], [1, 7], (x, y) => round(x, y, 0, 0, 8, 8));
    v.paint("b", [1, 6], [1, 6], 0, (x, y) => round(x, y, 1, 1, 6, 6));
    v.paint("b", [1, 6], [1, 6], 8, (x, y) => round(x, y, 1, 1, 6, 6));
    v.paint("a", [1, 6], [1, 6], 8, (x, y) => round(x, y, 2, 2, 4, 4)).paint("l", [3, 4], [3, 4], 8);
  },
});
