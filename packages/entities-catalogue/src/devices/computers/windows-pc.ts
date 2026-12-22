import { lamp, product } from "../../product.ts";
import { keyboard } from "./laptop.ts";

/** A home-built PC: a white tower with lit fans behind glass, and a wide monitor showing the Start menu. */
export const windowsPc = product({
  name: "Windows PC",
  size: { width: 16, depth: 9, height: 10 },
  colours: { body: "#e9ebee", accent: "#1b1d22", light: "#2d8ff0" },
  iconSlots: [{ name: "screen", face: "front", u: 8, v: 4, width: 6, height: 4, inset: 6 }],
  draw(b, p) {
    // The monitor on its foot.
    b.box(p.accent, [8.6, 0, 1], [13, 0.3, 4], { bevel: 0.1 });
    b.box(p.accent, [10.2, 0.2, 1.4], [11.4, 4.5, 2.1], { bevel: 0.1 });
    b.box(p.accent, [5.65, 2.9, 2], [15.95, 9.3, 2.8], { bevel: 0.12 });
    b.box(p.light, [5.95, 3.3, 2.75], [15.65, 9, 2.87], { bevel: 0 });
    // The Start menu over a taskbar with its icons in the middle.
    b.box(p.white, [5.95, 3.3, 2.85], [15.65, 4, 2.92], { bevel: 0 });
    b.box(p.white, [9, 4.35, 2.85], [12.6, 7.6, 2.92], { bevel: 0.1 });
    for (const [i, colour] of [p.light, p.amber, p.green, p.red, p.accent, p.light].entries()) {
      const [x, y] = [9.35 + (i % 3) * 1.02, 6.25 - Math.floor(i / 3) * 1.15];
      b.box(colour, [x, y, 2.9], [x + 0.8, y + 0.8, 2.97], { bevel: 0.1 });
    }
    for (const [i, colour] of [p.light, p.amber, p.accent, p.green].entries())
      b.box(colour, [9.25 + i * 0.85, 3.45, 2.9], [9.75 + i * 0.85, 3.85, 2.97], { bevel: 0.05 });
    // Keyboard and mouse.
    b.box(p.accent, [6.2, 0, 5.4], [13.6, 0.4, 8.3], { bevel: 0.1 });
    keyboard(b, p.body, 0.4, [6.3, 5.5], [13.5, 8.2], 8, 3);
    b.box(p.accent, [14.3, 0, 5.9], [15.6, 0.6, 8], { bevel: 0.3 });
    // The tower: a mesh front with three lit fans, and a glass side over the works.
    b.box(p.body, [0.05, 0.1, 0.1], [4.95, 9.95, 8.8], { bevel: 0.15 });
    b.box(p.accent, [0.45, 0.5, 8.7], [4.55, 9.5, 8.88], { bevel: 0.1 });
    const hues = [p.light, p.red, p.green];
    for (const [i, hue] of hues.entries()) {
      const y = 2 + i * 3;
      b.ring(hue, [2.5, y, 8.88], 1.15, 0.11, { axis: "z", glow: true });
      b.move("roll", [2.5, y, 8.9], (fan) => {
        fan.box(p.metal, [1.65, y - 0.16, 8.86], [3.35, y + 0.16, 8.95], { bevel: 0 });
        fan.box(p.metal, [2.34, y - 0.85, 8.86], [2.66, y + 0.85, 8.95], { bevel: 0 });
      });
    }
    b.box(p.accent, [4.85, 0.8, 0.7], [4.98, 9.3, 8.1], { bevel: 0.05 });
    b.ring(p.light, [4.98, 7, 4.5], 0.9, 0.06, { axis: "x", glow: true });
    b.ring(p.red, [4.98, 7, 6.8], 0.9, 0.06, { axis: "x", glow: true });
    b.box(p.body, [4.9, 3.2, 1.5], [5.03, 4.5, 7.2], { bevel: 0 });
    b.box(p.green, [4.95, 2.6, 1.5], [5.04, 2.95, 7.2], { bevel: 0, glow: true });
    lamp(b, p.light, [3.65, 9.9, 7.6], [4.25, 10, 8.2], 2.4);
    // Behind: the ports, a fan and the power supply.
    b.box(p.accent, [3.05, 5, 0.02], [4.35, 9, 0.2], { bevel: 0 });
    b.ring(p.accent, [1.65, 7.6, 0.1], 0.9, 0.09, { axis: "z" });
    b.box(p.accent, [0.65, 0.6, 0.02], [4.35, 2.4, 0.2], { bevel: 0 });
  },
  voxels(v) {
    v.paint("a", [9, 12], [1, 3], 0).paint("a", [10, 11], 1, [1, 3]);
    v.paint("a", [6, 15], [1, 2], [3, 9]).paint("l", [7, 14], 2, [4, 8]);
    v.paint("b", [7, 14], 2, 4).paint("b", [9, 11], 2, [5, 7]);
    v.paint("b", [6, 12], [6, 8], 0).paint("a", [7, 11], 7, 0, (x) => x % 2 === 1);
    v.paint("a", 14, [6, 7], 0);
    v.paint("b", [0, 4], [0, 8], [0, 9]);
    v.paint("a", [1, 3], 8, [1, 8]).paint("b", 2, 8, [1, 8], (_x, _y, z) => z % 3 !== 0);
    v.paint("a", 4, [4, 7], [2, 8]).paint("l", 4, [5, 6], [6, 7]).paint("b", 4, [4, 6], 4);
  },
});
