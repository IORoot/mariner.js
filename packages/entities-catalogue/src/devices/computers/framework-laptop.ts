import { product } from "../../product.ts";
import { keyboard, leaning } from "./laptop.ts";

/** Plain aluminium with a tall screen in a clip-on orange bezel, and ports that slide out of its sides. */
export const frameworkLaptop = product({
  name: "Framework Laptop",
  size: { width: 11, depth: 10, height: 9 },
  colours: { body: "#d3d6d9", accent: "#ff7a2f", light: "#26313f" },
  iconSlots: [{ name: "screen", face: "front", u: 3, v: 3, width: 5, height: 5, inset: 8 }],
  draw(b, p) {
    b.box(p.body, [0.35, 0, 1.6], [10.65, 1.15, 9.95], { bevel: 0.2 });
    keyboard(b, p.light, 1.17, [0.7, 2.6], [10.3, 6.4], 10);
    b.box(p.light, [3.2, 1.1, 6.9], [7.8, 1.19, 9.5], { bevel: 0.05 });
    b.box(p.body, [3.35, 1.12, 7.05], [7.65, 1.25, 9.35], { bevel: 0.05 });
    // Expansion cards, two to a side, one of them pulled part way out.
    for (const [x0, x1] of [
      [0.02, 1],
      [10, 10.98],
    ] as const) {
      b.box(p.accent, [x0, 0.25, 2.5], [x1, 0.95, 4.3], { bevel: 0.05 });
      b.box(p.light, [x0 + 0.15, 0.25, 4.7], [x1 - 0.15, 0.95, 6.5], { bevel: 0.05 });
    }
    b.box(p.light, [10.9, 0.45, 2.9], [11, 0.75, 3.9], { bevel: 0 });
    // The lid: a terminal, its cursor blinking.
    const lid = leaning(b, [1.15, 2.05], 0.09);
    lid(p.light, [0.8, -0.1], [10.2, 0.5], -0.45, -0.05);
    lid(p.body, [0.35, 0.2], [10.65, 7.75], -0.45, -0.15);
    lid(p.accent, [0.37, 0.25], [10.63, 7.7], -0.17, 0);
    lid(p.light, [1.05, 1], [9.95, 7.05], -0.02, 0.03);
    const lines = [
      [1.6, 4.2, p.green],
      [1.6, 7.6, p.white],
      [2.4, 6.4, p.white],
      [2.4, 8.4, p.accent],
      [1.6, 5, p.green],
    ] as const;
    for (const [i, [from, to, colour]] of lines.entries())
      lid(colour, [from, 6.1 - i * 0.95], [to, 6.5 - i * 0.95], 0.02, 0.07);
    b.move("blink", [5.7, 3.6, 1.9], (cursor) =>
      leaning(cursor, [1.15, 2.05], 0.09)(p.white, [5.4, 2.2], [6, 2.8], 0.02, 0.07),
    );
  },
  voxels(v) {
    v.paint("b", [0, 10], [1, 9], 0);
    v.paint("l", [1, 9], [3, 5], 0, (x, y) => (x + y) % 2 === 0);
    v.paint("a", [0, 10], [2, 3], 0, (x) => x === 0 || x === 10);
    v.paint("l", [0, 10], 5, 0, (x) => x === 0 || x === 10);
    v.paint("b", [0, 10], 0, [1, 8]).paint("a", [0, 10], 1, [1, 8]);
    v.paint("l", [1, 9], 1, [2, 7]);
    v.paint("a", [2, 5], 1, 6).paint("a", [2, 4], 1, 4);
  },
});
