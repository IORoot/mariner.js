import { lamp, product } from "../../product.ts";
import { keyboard } from "./laptop.ts";

/** A home-built PC: a white tower with lit fans behind glass, and a wide monitor showing the Start menu. */
export const windowsPc = product({
  name: "Windows PC",
  size: { width: 16, depth: 9, height: 10 },
  colours: { body: "#e9ebee", accent: "#1b1d22", light: "#2d8ff0" },
  iconSlots: [{ name: "screen", face: "front", u: 2, v: 4, width: 6, height: 4, inset: 6 }],
  draw(b, p) {
    // The monitor on its foot.
    b.box(p.accent, [3, 0, 1], [7.4, 0.3, 4], { bevel: 0.1 });
    b.box(p.accent, [4.6, 0.2, 1.4], [5.8, 4.5, 2.1], { bevel: 0.1 });
    b.box(p.accent, [0.05, 2.9, 2], [10.35, 9.3, 2.8], { bevel: 0.12 });
    b.box(p.light, [0.35, 3.3, 2.75], [10.05, 9, 2.87], { bevel: 0 });
    // The Start menu over a taskbar with its icons in the middle.
    b.box(p.white, [0.35, 3.3, 2.85], [10.05, 4, 2.92], { bevel: 0 });
    b.box(p.white, [3.4, 4.35, 2.85], [7, 7.6, 2.92], { bevel: 0.1 });
    for (const [i, colour] of [p.light, p.amber, p.green, p.red, p.accent, p.light].entries()) {
      const [x, y] = [3.75 + (i % 3) * 1.02, 6.25 - Math.floor(i / 3) * 1.15];
      b.box(colour, [x, y, 2.9], [x + 0.8, y + 0.8, 2.97], { bevel: 0.1 });
    }
    for (const [i, colour] of [p.light, p.amber, p.accent, p.green].entries())
      b.box(colour, [3.65 + i * 0.85, 3.45, 2.9], [4.15 + i * 0.85, 3.85, 2.97], { bevel: 0.05 });
    // Keyboard and mouse.
    b.box(p.accent, [0.6, 0, 5.4], [8, 0.4, 8.3], { bevel: 0.1 });
    keyboard(b, p.body, 0.4, [0.7, 5.5], [7.9, 8.2], 8, 3);
    b.box(p.accent, [8.7, 0, 5.9], [10, 0.6, 8], { bevel: 0.3 });
    // The tower: a mesh front with three lit fans, and a glass side over the works.
    b.box(p.body, [11, 0.1, 0.1], [15.9, 9.95, 8.8], { bevel: 0.15 });
    b.box(p.accent, [11.4, 0.5, 8.7], [15.5, 9.5, 8.88], { bevel: 0.1 });
    const hues = [p.light, p.red, p.green];
    for (const [i, hue] of hues.entries()) {
      const y = 2 + i * 3;
      b.ring(hue, [13.45, y, 8.88], 1.15, 0.11, { axis: "z", glow: true });
      b.move("roll", [13.45, y, 8.9], (fan) => {
        fan.box(p.metal, [12.6, y - 0.16, 8.86], [14.3, y + 0.16, 8.95], { bevel: 0 });
        fan.box(p.metal, [13.29, y - 0.85, 8.86], [13.61, y + 0.85, 8.95], { bevel: 0 });
      });
    }
    b.box(p.accent, [15.8, 0.8, 0.7], [15.93, 9.3, 8.1], { bevel: 0.05 });
    b.ring(p.light, [15.93, 7, 2.2], 0.95, 0.06, { axis: "x", glow: true });
    b.ring(p.red, [15.93, 7.1, 5.2], 0.85, 0.06, { axis: "x", glow: true });
    b.box(p.body, [15.85, 3.2, 1.5], [15.98, 4.5, 7.2], { bevel: 0 });
    b.box(p.green, [15.9, 2.6, 1.5], [15.99, 2.95, 7.2], { bevel: 0, glow: true });
    lamp(b, p.light, [14.6, 9.9, 7.6], [15.2, 10, 8.2], 2.4);
    // Behind: the ports, a fan and the power supply.
    b.box(p.accent, [14, 5, 0.02], [15.3, 9, 0.2], { bevel: 0 });
    b.ring(p.accent, [12.6, 7.6, 0.1], 0.9, 0.09, { axis: "z" });
    b.box(p.accent, [11.6, 0.6, 0.02], [15.3, 2.4, 0.2], { bevel: 0 });
  },
  voxels(v) {
    v.paint("a", [3, 6], [1, 3], 0).paint("a", [4, 5], 1, [1, 3]);
    v.paint("a", [0, 9], [1, 2], [3, 9]).paint("l", [1, 8], 2, [4, 8]);
    v.paint("b", [1, 8], 2, 4).paint("b", [3, 5], 2, [5, 7]);
    v.paint("a", [0, 7], [5, 7], 0).paint("b", [1, 6], 6, 0, (x) => x % 2 === 1);
    v.paint("a", 9, [6, 7], 0);
    v.paint("b", [11, 15], [0, 8], [0, 9]);
    v.paint("a", [12, 14], 8, [1, 8]).paint("l", 13, 8, [1, 8], (_x, _y, z) => z % 3 !== 0);
    v.paint("a", 15, [1, 7], [1, 8]).paint("l", 15, [2, 3], [6, 7]).paint("l", 15, [2, 6], 3);
  },
});
