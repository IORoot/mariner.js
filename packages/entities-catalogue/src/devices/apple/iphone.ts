import { lamp, product, rounded } from "../../product.ts";

/** The 17 Pro in its orange: standing, lit, with the camera bar right across its back. */
export const iphone = product({
  name: "iPhone",
  size: { width: 5, depth: 2, height: 10 },
  colours: { body: "#f0772b", accent: "#17171a", light: "#a9d4ff" },
  iconSlots: [{ name: "screen", face: "front", u: 1, v: 3, width: 3, height: 3 }],
  draw(b, p) {
    b.slab(p.body, rounded([0.03, 0.02], [4.97, 9.98], 1.05), 0.5, 1.72, "z");
    b.slab(p.accent, rounded([0.17, 0.16], [4.83, 9.84], 0.92), 1.7, 1.88, "z");
    b.slab(p.light, rounded([0.4, 0.4], [4.6, 9.6], 0.7), 1.86, 1.92, "z");
    // The Dynamic Island, its camera light on.
    b.box(p.accent, [1.6, 8.75, 1.9], [3.4, 9.25, 1.97], { bevel: 0.2 });
    lamp(b, p.green, [2.95, 8.88, 1.95], [3.2, 9.12, 1.99], 3);
    // Apps, and the four in the dock on their tray.
    const apps = [p.green, p.accent, p.amber, p.red, p.blue, p.green, p.accent, p.red, p.blue];
    for (const [i, colour] of apps.entries()) {
      const [x, y] = [0.8 + (i % 3) * 1.2, 7.1 - Math.floor(i / 3) * 1.45];
      b.box(colour, [x, y, 1.9], [x + 0.95, y + 0.95, 1.97], { bevel: 0.25 });
    }
    b.box(p.white, [0.62, 0.7, 1.9], [4.38, 2.2, 1.95], { bevel: 0.35 });
    for (const [i, colour] of [p.green, p.blue, p.red].entries())
      b.box(colour, [0.82 + i * 1.2, 0.98, 1.93], [1.77 + i * 1.2, 1.93, 1.98], { bevel: 0.25 });
    // Behind: the camera bar with its three lenses, flash and microphone, and the glass below.
    b.box(p.body, [0.2, 6.7, 0.22], [4.8, 9.75, 0.6], { bevel: 0.35 });
    for (const [x, y] of [
      [3.9, 8.9],
      [3.9, 7.55],
      [2.75, 8.22],
    ] as const) {
      b.cylinder(p.metal, [x, y, 0.16], 0.6, 0.2, { axis: "z" });
      b.cylinder(p.accent, [x, y, 0.1], 0.45, 0.18, { axis: "z" });
    }
    b.cylinder(p.white, [0.95, 8.95, 0.17], 0.3, 0.2, { axis: "z" });
    b.cylinder(p.accent, [0.95, 7.5, 0.17], 0.3, 0.2, { axis: "z" });
    b.slab(p.body, rounded([0.6, 0.7], [4.4, 6.2], 0.6), 0.38, 0.52, "z");
    // Its buttons.
    b.box(p.metal, [4.94, 6.4, 0.95], [5, 7.6, 1.3], { bevel: 0 });
  },
  voxels(v) {
    v.paint("b", [0, 4], [0, 1], [0, 9]);
    v.paint("l", [1, 3], 1, [1, 8]).paint("a", 2, 1, 8);
    v.paint("a", [1, 3], 1, [3, 6], (x, _, z) => x !== 2 && z % 2 === 0);
    v.paint("a", [1, 3], 0, [6, 8], (x, _, z) => (x === 2 ? z === 7 : x === 3 && z !== 7));
  },
});
