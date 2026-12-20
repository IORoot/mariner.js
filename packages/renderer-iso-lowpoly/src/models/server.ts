/** A rack tower: drive bays with lamps, a readout, side vents and a fan on the roof. */
import { DARK, METAL, model, shade } from "./kit.ts";

export const server = model([5, 9, 6], (kit, { body, accent, light }) => {
  for (const x of [0.35, 3.75]) for (const z of [0.35, 4.75]) kit.box(DARK, [x, 0, z], [x + 0.9, 0.5, z + 0.9]);
  kit.box(accent, [0.3, 0.35, 0.3], [4.7, 0.95, 5.5]);
  kit.box(body, [0.25, 0.85, 0.25], [4.75, 8.1, 5.45], { bevel: 0.45 });
  kit.box(accent, [0.45, 8, 0.45], [4.55, 8.5, 5.25], { bevel: 0.18 });
  // Bumpers down the front corners.
  for (const x of [0.15, 4.35]) {
    for (const y of [1.1, 6.9]) kit.box(METAL, [x, y, 5.05], [x + 0.5, y + 1, 5.65], { bevel: 0.15 });
  }

  // The front: a recessed face of four bays under a readout.
  kit.box(DARK, [0.7, 1.2, 5.3], [4.3, 7.7, 5.62]);
  [1.45, 2.55, 3.65, 4.75].forEach((y, bay) => {
    kit.box(shade(accent, 0.25), [0.9, y, 5.5], [4.1, y + 0.9, 5.82], { bevel: 0.1 });
    kit.box(METAL, [1.15, y + 0.33, 5.78], [2.6, y + 0.57, 5.95], { bevel: 0.06 });
    kit.box(shade(light, -0.65), [3.3, y + 0.28, 5.78], [3.75, y + 0.62, 5.86], { bevel: 0 });
    kit.part(
      `led:bay${bay}`,
      [3.5, y + 0.45, 5.9],
      (led) => led.box(light, [3.3, y + 0.26, 5.82], [3.75, y + 0.64, 5.96], { glow: true, bevel: 0 }),
      { period: 0.7 + bay * 0.45 },
    );
  });
  kit.box(METAL, [0.9, 5.95, 5.5], [4.1, 7.5, 5.76], { bevel: 0.1 });
  kit.screen("main", light, [2.5, 6.72, 5.78], 2.9, 1.25);

  // The right side: a stripe, vents and a handle.
  kit.box(light, [4.7, 7.1, 0.8], [4.82, 7.45, 4.8], { glow: true, bevel: 0 });
  for (let i = 0; i < 6; i++) kit.box(DARK, [4.68, 2 + i * 0.6, 1.2], [4.84, 2.3 + i * 0.6, 4.2], { bevel: 0 });
  kit.box(accent, [4.65, 5.9, 0.9], [4.9, 6.6, 4.5], { bevel: 0.1 });
  kit.box(METAL, [4.82, 6.1, 1.4], [5, 6.4, 4], { bevel: 0.07 });

  // The roof fan.
  kit.cylinder(DARK, [2.5, 8.5, 2.85], 1.7, 0.2, { bevel: 0.05 });
  kit.part("fan:roof", [2.5, 8.68, 2.85], (fan) => {
    for (const [x, z] of [
      [1.4, 0.3],
      [0.3, 1.4],
    ] as const) {
      fan.box(METAL, [2.5 - x, 8.6, 2.85 - z], [2.5 + x, 8.72, 2.85 + z], { bevel: 0.05 });
    }
    fan.cylinder(light, [2.5, 8.72, 2.85], 0.45, 0.25);
  });
  kit.ring(METAL, [2.5, 8.82, 2.85], 1.65, 0.14);
});
