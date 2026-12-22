import { product } from "../../product.ts";
import { keyboard, leaning } from "./laptop.ts";

/** A Surface Pro: a tablet propped on its kickstand, a thin red keyboard cover clipped on, a pen at its side. */
export const surface = product({
  name: "Surface",
  size: { width: 11, depth: 11, height: 8 },
  colours: { body: "#c4c9cf", accent: "#e4163f", light: "#58b4f5" },
  iconSlots: [{ name: "screen", face: "front", u: 2, v: 2, width: 6, height: 4, inset: 7 }],
  draw(b, p) {
    // The cover, propped up at the back against the screen's lower edge.
    b.slab(
      p.accent,
      [
        [3.9, 0.45],
        [4.9, 0.1],
        [10.95, 0],
        [10.95, 0.3],
        [4.9, 0.42],
        [3.9, 0.85],
      ],
      0.25,
      10.15,
      "x",
    );
    keyboard(b, p.white, 0.45, [0.6, 5], [9.8, 8.3], 9);
    b.box(p.white, [3.3, 0.25, 8.65], [7.1, 0.4, 10.6], { bevel: 0.03 });
    // The kickstand: a plate from half way up the back to the desk.
    b.slab(
      p.body,
      [
        [0.05, 0],
        [0.35, 0],
        [2.6, 4],
        [2.3, 4],
      ],
      1,
      9.4,
      "x",
    );
    const slate = leaning(b, [0.16, 4], 0.3);
    slate(p.body, [0.1, 0], [10.3, 7.9], -0.5, -0.05);
    slate(p.dark, [0.15, 0.05], [10.25, 7.85], -0.07, 0);
    slate(p.light, [0.7, 0.75], [9.7, 7.25], -0.02, 0.04);
    // A page being drawn on, and a taskbar.
    slate(p.white, [1.8, 2.1], [8.6, 6.6], 0.02, 0.07);
    for (const [i, up] of [2.8, 3.7, 4.6, 5.3, 4.4, 3.5].entries())
      slate(i < 3 ? p.accent : p.dark, [2.5 + i * 0.9, up], [3.4 + i * 0.9, up + 1.05], 0.05, 0.1);
    slate(p.white, [0.7, 0.75], [9.7, 1.4], 0.02, 0.07);
    // The pen on its magnet, and the camera's lamp.
    slate(p.accent, [10.35, 2], [10.8, 7], -0.45, -0.05);
    slate(p.body, [10.35, 1.5], [10.8, 2], -0.4, -0.1);
    b.move("blink", [5.2, 7.4, 1.9], (lamp) => leaning(lamp, [0.16, 4], 0.3)(p.white, [5, 7.4], [5.4, 7.75], 0, 0.06));
  },
  voxels(v) {
    v.paint("a", [0, 9], [4, 10], 0);
    v.paint("b", [1, 8], [6, 8], 0, (x, y) => (x + y) % 2 === 0);
    v.paint("b", [0, 9], [2, 3], [0, 7]).paint("l", [1, 8], 3, [1, 6]);
    v.paint("a", 10, 3, [2, 6]);
    v.paint("b", [1, 8], 1, [1, 2]).paint("b", [1, 8], 0, 0);
  },
});
