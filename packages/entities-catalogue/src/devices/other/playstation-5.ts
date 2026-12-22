import { lamp, product } from "../../product.ts";

/** Standing: a black core between two white plates that flare out above it like a collar, lit blue inside. */
export const playstation5 = product({
  name: "PlayStation 5",
  size: { width: 5, depth: 9, height: 13 },
  colours: { body: "#f2f3f5", accent: "#17181c", light: "#2f8dff" },
  iconSlots: [{ name: "side", face: "right", u: 2, v: 4, width: 5, height: 5 }],
  draw(b, p) {
    b.cylinder(p.accent, [2.5, 0.2, 4.5], 2.3, 0.4);
    b.box(p.accent, [1.1, 0.3, 0.7], [3.9, 11.4, 8.2], { bevel: 0.2 });
    // One plate, seen from the front, and its mirror image.
    const plate: [number, number][] = [
      [3.65, 0.5],
      [4.5, 0.4],
      [4.8, 1.6],
      [4.88, 3.5],
      [4.88, 9.5],
      [4.95, 11.4],
      [4.98, 12.98],
      [4.55, 12.7],
      [4.1, 11.9],
      [3.8, 10.6],
      [3.65, 8.8],
    ];
    b.slab(p.body, plate, 0.1, 8.9, "z");
    b.slab(p.body, plate.map(([x, y]): [number, number] => [5 - x, y]).reverse(), 0.1, 8.9, "z");
    // Light spilling out where the plates meet the core.
    for (const x of [1.36, 3.34]) b.box(p.light, [x, 6.6, 8.1], [x + 0.3, 11.3, 8.4], { bevel: 0, glow: true });
    for (const x of [1.4, 3.3]) b.box(p.light, [x, 11.3, 1], [x + 0.3, 11.5, 8.2], { bevel: 0, glow: true });
    // The disc slot, a USB port, and the power light.
    b.box(p.metal, [2.75, 1.6, 8.1], [3.05, 5.6, 8.3], { bevel: 0 });
    b.box(p.metal, [1.75, 4, 8.1], [2.15, 5, 8.3], { bevel: 0.05 });
    lamp(b, p.light, [1.7, 2, 8.1], [2.2, 2.6, 8.35], 2.4);
    // Fins behind.
    for (let i = 0; i < 6; i++) b.box(p.metal, [1.6, 3 + i * 1.3, 0.5], [3.4, 3.5 + i * 1.3, 0.75], { bevel: 0 });
  },
  voxels(v) {
    v.paint("a", [1, 3], [1, 7], [0, 10]);
    for (const x of [0, 4]) v.paint("b", x, [0, 8], [0, 12], (_, y, z) => !((y === 0 || y === 8) && z === 0));
    v.paint("l", [1, 3], 7, [5, 10], (x) => x !== 2).paint("l", [1, 3], [1, 7], 10, (x) => x !== 2);
  },
});
