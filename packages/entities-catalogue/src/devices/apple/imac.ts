import { lamp, product, rounded } from "../../product.ts";

/** The thin 24-inch one in blue: white round the screen, the deep chin below it, and its keyboard and mouse. */
export const imac = product({
  name: "iMac",
  size: { width: 15, depth: 8, height: 14 },
  colours: { body: "#2f8be0", accent: "#f3f5f8", light: "#a5d8ff" },
  iconSlots: [{ name: "screen", face: "front", inset: 5, u: 5, v: 7, width: 5, height: 5 }],
  draw(b, p) {
    // The stand: a plate bent up behind the screen.
    b.slab(p.body, rounded([4.6, 0.4], [10.4, 5], 0.5), 0, 0.35, "y");
    b.box(p.body, [4.9, 0.2, 0.5], [10.1, 5.6, 0.95], { bevel: 0.1 });
    b.box(p.body, [6, 4.6, 0.8], [9, 6.6, 2.3], { bevel: 0.2 });
    // The screen, pale round the picture.
    b.slab(p.body, rounded([0.03, 2.3], [14.97, 13.98], 0.6), 2.1, 2.8, "z");
    b.slab(p.accent, rounded([0.15, 5], [14.85, 13.86], 0.5), 2.78, 2.88, "z");
    b.box(p.light, [0.8, 5.6, 2.86], [14.2, 13.2, 2.94], { bevel: 0.1 });
    lamp(b, p.green, [7.3, 13.35, 2.86], [7.7, 13.7, 2.95], 3);
    // Its wallpaper, a window with a picture and text and the dock.
    b.slab(
      p.body,
      [
        [0.9, 5.7],
        [14.1, 5.7],
        [14.1, 10.4],
        [12, 11],
        [9, 9.8],
        [6, 7.8],
        [3, 7.6],
        [0.9, 8.6],
      ],
      2.92,
      2.96,
      "z",
    );
    b.box(p.accent, [2, 7.6, 2.94], [7.8, 12.2, 2.99], { bevel: 0.2 });
    b.box(p.red, [2.4, 9.7, 2.97], [7.4, 11.8, 3.03], { bevel: 0.1 });
    for (const [i, width] of [5, 3.4].entries())
      b.box(p.dark, [2.4, 8.8 - i * 0.75, 2.97], [2.4 + width, 9.15 - i * 0.75, 3.03], { bevel: 0 });
    b.box(p.accent, [4, 5.9, 2.94], [11, 6.95, 2.99], { bevel: 0.3 });
    for (const [i, colour] of [p.blue, p.red, p.green, p.amber, p.dark].entries())
      b.box(colour, [4.4 + i * 1.3, 6.1, 2.97], [5.2 + i * 1.3, 6.75, 3.03], { bevel: 0 });
    // The keyboard, and the mouse.
    b.slab(p.body, rounded([2, 5.5], [10.6, 7.95], 0.4), 0, 0.35, "y");
    for (let row = 0; row < 3; row++)
      for (let key = 0; key < 8; key++) {
        const [x, z] = [2.25 + key * 1.03, 5.7 + row * 0.72];
        b.box(p.accent, [x, 0.33, z], [x + 0.83, 0.5, z + 0.54], { bevel: 0 });
      }
    b.slab(p.body, rounded([11.6, 5.6], [13.2, 7.95], 0.75), 0, 0.3, "y");
    b.slab(p.accent, rounded([11.7, 5.7], [13.1, 7.85], 0.68), 0.28, 0.6, "y");
  },
  voxels(v) {
    v.paint("b", [5, 9], [0, 4], 0).paint("b", [5, 9], 0, [0, 6]);
    v.paint("b", [0, 14], [1, 2], [2, 13]);
    v.paint("a", [0, 14], 2, [5, 13]).paint("l", [1, 13], 2, [6, 12]);
    v.paint("b", [1, 13], 2, [6, 9], (x, _, z) => z <= 6 + Math.max(0, Math.floor((x - 5) / 3)));
    v.paint("a", [3, 6], 2, [8, 10]);
    v.paint("b", [2, 10], [6, 7], 0).paint("a", [2, 10], [6, 7], 0, (x, y) => (x + y) % 2 === 0);
    v.paint("a", 12, [6, 7], 0);
  },
});
