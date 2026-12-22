import { product } from "../../product.ts";

/** Standing on its kickstand, a game on its screen, with the blue and red Joy-Con. */
export const nintendoSwitch = product({
  name: "Nintendo Switch",
  size: { width: 12, depth: 2, height: 6 },
  // The Joy-Con are the first two; the console between them is the third.
  colours: { body: "#4fd2f2", accent: "#ff4a4a", light: "#1c1d22" },
  iconSlots: [{ name: "screen", face: "front", u: 4, v: 1, width: 4, height: 4 }],
  draw(b, p) {
    // The left Joy-Con, round at its outer corners, and the right as its mirror image.
    const quarter = (y: number, from: number) =>
      Array.from({ length: 7 }, (_, i): [number, number] => {
        const angle = ((from + i / 6) * Math.PI) / 2;
        return [1.55 + Math.cos(angle) * 1.5, y + Math.sin(angle) * 1.5];
      });
    const grip: [number, number][] = [[2.7, 0.03], [2.7, 5.97], ...quarter(4.47, 1), ...quarter(1.53, 2)];
    b.slab(p.body, grip, 0.5, 1.7, "z");
    b.slab(p.accent, grip.map(([x, y]): [number, number] => [12 - x, y]).reverse(), 0.5, 1.7, "z");
    b.box(p.light, [2.7, 0.05, 0.6], [9.3, 5.95, 1.65], { bevel: 0.08 });
    const stick = (x: number, y: number) => {
      b.cylinder(p.metal, [x, y, 1.7], 0.88, 0.1, { axis: "z" });
      b.cylinder(p.light, [x, y, 1.72], 0.72, 0.16, { axis: "z" });
      b.cylinder(p.light, [x, y, 1.85], 0.5, 0.26, { axis: "z" });
    };
    const buttons = (x: number, y: number) => {
      for (const [dx, dy] of [
        [0.55, 0],
        [-0.55, 0],
        [0, 0.55],
        [0, -0.55],
      ] as const)
        b.cylinder(p.light, [x + dx, y + dy, 1.76], 0.28, 0.2, { axis: "z" });
    };
    stick(1.4, 4.3);
    buttons(1.4, 2.2);
    buttons(10.6, 4.3);
    stick(10.6, 2.2);
    b.box(p.light, [1.8, 5.35, 1.65], [2.4, 5.6, 1.78], { bevel: 0 });
    b.box(p.light, [9.6, 5.35, 1.65], [10.2, 5.6, 1.78], { bevel: 0 });
    // The game: hills under a sky, a coin to jump for.
    b.box(p.blue, [3.2, 0.7, 1.6], [8.8, 5.3, 1.72], { bevel: 0 });
    b.box(p.green, [3.2, 0.7, 1.68], [8.8, 1.7, 1.78], { bevel: 0 });
    b.box(p.green, [6.8, 1.6, 1.68], [8.8, 2.7, 1.78], { bevel: 0 });
    b.box(p.white, [3.7, 4.1, 1.68], [5.3, 4.7, 1.76], { bevel: 0 });
    b.box(p.amber, [7.4, 3.6, 1.68], [8, 4.4, 1.78], { bevel: 0.1 });
    b.move("bob", [4.8, 2.2, 1.75], (hero) => hero.box(p.red, [4.4, 1.75, 1.7], [5.2, 2.75, 1.82], { bevel: 0 }));
    // Behind: the kickstand.
    b.beam(p.light, [5, 3.6, 0.6], [5, 0.15, 0.15], 0.25);
    b.beam(p.light, [7, 3.6, 0.6], [7, 0.15, 0.15], 0.25);
  },
  voxels(v) {
    v.paint("b", [0, 2], [0, 1], [0, 5]).paint("a", [9, 11], [0, 1], [0, 5]);
    v.paint(".", [0, 11], [0, 1], [0, 5], (x, _, z) => (x === 0 || x === 11) && (z === 0 || z === 5));
    v.paint("l", [3, 8], [0, 1], [0, 5]);
    v.paint("l", 1, 1, [2, 4], (_x, _y, z) => z !== 3).paint("l", 10, 1, [1, 3], (_x, _y, z) => z !== 2);
    // The game: ground, a hero and something to jump for.
    v.paint("b", [4, 7], 1, 1).paint("a", 5, 1, 2).paint("b", 7, 1, 4);
  },
});
