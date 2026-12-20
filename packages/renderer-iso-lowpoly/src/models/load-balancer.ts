/** One way in, fanning out to three machines: a diagram of itself, on a slab. */
import { DARK, METAL, model, shade } from "./kit.ts";

export const loadBalancer = model([14, 4, 11], (kit, { body, accent, light }) => {
  kit.box(DARK, [0, 0, 0], [14, 0.7, 11], { bevel: 0.3 });
  kit.box(accent, [0.3, 0.6, 0.3], [13.7, 0.9, 10.7]);
  // The wires: a trunk, a spine across and a branch to each, with arrow heads.
  const wire = (x0: number, z0: number, x1: number, z1: number) =>
    kit.box(light, [x0, 0.85, z0], [x1, 1.05, z1], { glow: true, bevel: 0 });
  wire(3, 5.25, 7, 5.75);
  wire(6.7, 1.25, 7.3, 9.75);
  for (const z of [1.5, 5.5, 9.5]) {
    wire(7, z - 0.25, 9.8, z + 0.25);
    kit.prism(
      light,
      [
        [9.5, z - 0.8],
        [11, z],
        [9.5, z + 0.8],
      ],
      0.85,
      1.1,
      { axis: "y", bevel: 0, glow: true },
    );
  }
  kit.cylinder(METAL, [7, 1.2, 5.5], 1.1, 0.7, { sides: 10 });

  // The way in.
  kit.box(body, [0.3, 0.7, 4], [3, 3.6, 7], { bevel: 0.45 });
  kit.box(accent, [0.6, 3.4, 4.3], [2.7, 4, 6.7], { bevel: 0.2 });
  kit.box(DARK, [0.7, 1.4, 6.85], [2.6, 2.8, 7.08]);

  // The three machines, each with a lamp that lights in turn.
  [0.2, 4.2, 8.2].forEach((z, i) => {
    kit.box(body, [11, 0.7, z], [13.7, 2.8, z + 2.6], { bevel: 0.35 });
    kit.box(METAL, [11.3, 2.7, z + 0.3], [13.4, 3.1, z + 2.3]);
    for (let slot = 0; slot < 2; slot++)
      kit.box(DARK, [13.6, 1.2 + slot * 0.6, z + 0.5], [13.78, 1.5 + slot * 0.6, z + 2.1], { bevel: 0 });
    kit.part(
      `led:target${i}`,
      [12.35, 3.2, z + 1.3],
      (led) => led.box(light, [11.8, 3.05, z + 0.8], [12.9, 3.5, z + 1.8], { glow: true, bevel: 0.15 }),
      { period: 1.5 },
    );
  });
});
