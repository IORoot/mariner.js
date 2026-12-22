import { lamp, product, rounded } from "../../product.ts";

/** The Quest 3: a white visor with three dark pills of cameras, its straps looped behind and over. */
export const metaQuest = product({
  name: "Meta Quest",
  size: { width: 10, depth: 9, height: 8 },
  colours: { body: "#eceef1", accent: "#202126", light: "#5aa9ff" },
  iconSlots: [{ name: "visor", face: "top", u: 3, v: 0, width: 4, height: 3, inset: 2 }],
  draw(b, p) {
    b.slab(p.body, rounded([0.05, 0.05], [9.95, 6], 2.1), 5.9, 8.7, "z");
    b.slab(p.body, rounded([0.45, 0.4], [9.55, 5.65], 1.8), 8.6, 8.85, "z");
    // The cushion that meets the face.
    b.slab(p.accent, rounded([0.9, 0.5], [9.1, 5.5], 1.7), 4.6, 6, "z");
    // Three pills: a camera over a sensor in the outer two, a light in the middle one.
    for (const x of [2.1, 5, 7.9]) {
      b.slab(p.accent, rounded([x - 0.68, 1.2], [x + 0.68, 4.9], 0.66), 8.75, 8.92, "z");
      b.cylinder(p.metal, [x, 4.1, 8.92], 0.4, 0.1, { axis: "z" });
      b.cylinder(p.accent, [x, 4.1, 8.94], 0.22, 0.1, { axis: "z" });
      if (x !== 5) b.cylinder(p.light, [x, 2.05, 8.92], 0.32, 0.1, { axis: "z" });
    }
    lamp(b, p.light, [4.75, 1.8, 8.85], [5.25, 2.3, 8.99], 2.2);
    // The strap round the head: a U lying on its side, open to the visor.
    const bend = (radius: number) =>
      Array.from({ length: 13 }, (_, i): [number, number] => {
        const angle = Math.PI * (1 + i / 12);
        return [5 + Math.cos(angle) * radius, 4.3 + Math.sin(angle) * radius];
      });
    b.slab(p.body, [[0.8, 6.2], ...bend(4.2), [9.2, 6.2], [8.6, 6.2], ...bend(3.6).reverse(), [1.4, 6.2]], 2.6, 4, "y");
    // And the one over the top, from the visor to the back.
    const arch = (height: number, reach: number) =>
      Array.from({ length: 13 }, (_, i): [number, number] => {
        const angle = (Math.PI * i) / 12;
        return [3.8 + Math.cos(angle) * reach, 3.4 + Math.sin(angle) * height];
      });
    b.slab(p.accent, [...arch(4.55, 3.65), ...arch(4.05, 3.15).reverse()], 4.3, 5.7, "x");
  },
  voxels(v) {
    // The straps: round the back at half height, and over the top.
    v.paint("b", 0, [1, 5], [2, 3]).paint("b", 9, [1, 5], [2, 3]).paint("b", [1, 8], 0, [2, 3]);
    v.paint("a", [4, 5], [1, 5], 7).paint("a", [4, 5], 0, [4, 6]).paint("a", [4, 5], 5, 6);
    v.paint("a", [1, 8], [4, 5], [0, 4]);
    v.paint("b", [0, 9], [6, 8], [0, 5], (x, _, z) => !((x === 0 || x === 9) && (z === 0 || z === 5)));
    v.paint("a", [1, 8], 8, [1, 4], (x) => x === 1 || x === 4 || x === 5 || x === 8);
    v.paint("l", 1, 8, 1).paint("l", 8, 8, 1);
  },
});
