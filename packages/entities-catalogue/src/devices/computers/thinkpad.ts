import { lamp, product } from "../../product.ts";
import { keyboard, leaning } from "./laptop.ts";

/** A square black box: the red nub in its keys, buttons above the trackpad, steel hinges, a battery behind. */
export const thinkpad = product({
  name: "ThinkPad",
  size: { width: 13, depth: 10, height: 8 },
  colours: { body: "#2c2d31", accent: "#e3202e", light: "#cfe0ee" },
  iconSlots: [{ name: "screen", face: "front", u: 4, v: 2, width: 5, height: 5, inset: 8 }],
  draw(b, p) {
    b.box(p.body, [0.05, 0, 1], [12.95, 1.3, 9.95], { bevel: 0.04 });
    b.box(p.body, [3, 0.1, 0.05], [10, 1.15, 1.2], { bevel: 0.15 });
    b.box(p.metal, [0.8, 1.2, 2.5], [12.2, 1.33, 6.3], { bevel: 0 });
    keyboard(b, p.body, 1.34, [0.8, 2.5], [12.2, 6.3], 11);
    b.ball(p.accent, [6.5, 1.5, 4.4], 0.45);
    // Trackpad under its three buttons, striped red.
    b.box(p.metal, [4.2, 1.25, 6.5], [8.8, 1.4, 7.25], { bevel: 0.03 });
    b.box(p.accent, [4.2, 1.3, 7.05], [8.8, 1.44, 7.3], { bevel: 0 });
    b.box(p.metal, [4.2, 1.25, 7.5], [8.8, 1.36, 9.5], { bevel: 0.03 });
    lamp(b, p.accent, [11.2, 1.25, 8.7], [11.8, 1.4, 9.3], 2.4);
    // Ports on the right.
    b.box(p.metal, [12.9, 0.4, 3], [12.98, 0.85, 4.2], { bevel: 0 });
    b.box(p.metal, [12.9, 0.4, 5], [12.98, 0.85, 6.6], { bevel: 0 });
    for (const x of [2.2, 10.8]) b.cylinder(p.metal, [x, 1.4, 1.85], 0.33, 1.5, { axis: "x" });
    // The lid, with a thick frame: thicker below than above.
    const lid = leaning(b, [1.45, 2.05], 0.12);
    lid(p.body, [0.05, 0.1], [12.95, 6.5], -0.6, 0);
    lid(p.light, [0.8, 1.05], [12.2, 5.95], -0.05, 0.05);
    // A spreadsheet.
    lid(p.blue, [0.8, 5.3], [12.2, 5.95], 0.03, 0.09);
    for (let i = 0; i < 4; i++) lid(p.metal, [0.8, 1.75 + i * 0.85], [12.2, 1.9 + i * 0.85], 0.03, 0.08);
    for (const x of [3, 6.2, 9.4]) lid(p.metal, [x, 1.05], [x + 0.15, 5.3], 0.03, 0.08);
  },
  voxels(v) {
    v.paint("b", [3, 9], 0, 0).paint("b", [0, 12], [1, 9], 0);
    v.paint("l", [1, 11], [3, 6], 0, (x, y) => (x + y) % 2 === 0);
    v.paint("b", [5, 7], [4, 6], 0).paint("a", 6, 5, 0);
    v.paint("a", [5, 7], 8, 0);
    v.paint("b", [0, 12], [0, 1], [1, 7]).paint("l", [1, 11], 1, [2, 6]);
  },
});
