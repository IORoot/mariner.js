/** A shipping container: ribbed sides, corner castings, locking doors and a beacon. */
import { DARK, METAL, model, shade } from "./kit.ts";

export const container = model([10, 5, 5], (kit, { body, accent, light }) => {
  kit.box(body, [0.35, 0.45, 0.35], [9.65, 4.6, 4.45], { bevel: 0.12 });
  // Ribs down the front and across the roof, leaving a flat placard amidships.
  for (let i = 0; i < 9; i++) {
    const x = 0.85 + i * 0.95;
    kit.box(shade(body, 0.18), [x, 4.5, 0.55], [x + 0.5, 4.8, 4.25]);
    if (x > 2.6 && x < 6.9) continue;
    kit.box(shade(body, 0.18), [x, 0.8, 4.3], [x + 0.5, 4.3, 4.75]);
  }
  kit.box(shade(body, 0.3), [3, 1, 4.35], [7, 4, 4.65]);
  // The frame and the eight castings.
  for (const y of [0.15, 4.35]) {
    for (const z of [0.15, 4.2]) kit.box(accent, [0.3, y, z], [9.7, y + 0.5, z + 0.55]);
    for (const x of [0.15, 9.3]) kit.box(accent, [x, y, 0.3], [x + 0.55, y + 0.5, 4.5]);
  }
  for (const x of [0, 9]) {
    for (const y of [0, 4.2])
      for (const z of [0, 4]) kit.box(METAL, [x, y, z], [x + 1, y + 0.8, z + 0.95], { bevel: 0.15 });
    kit.box(accent, [x === 0 ? 0.1 : 9.35, 0.6, 0.2], [x === 0 ? 0.65 : 9.9, 4.4, 0.75]);
    kit.box(accent, [x === 0 ? 0.1 : 9.35, 0.6, 4.05], [x === 0 ? 0.65 : 9.9, 4.4, 4.7]);
  }
  // The doors: a seam, four locking bars and their handles.
  kit.box(DARK, [9.6, 0.6, 2.33], [9.72, 4.4, 2.47], { bevel: 0 });
  for (const z of [1.1, 1.75, 3.05, 3.7]) {
    kit.cylinder(METAL, [9.82, 2.5, z], 0.12, 3.8, { sides: 6 });
    kit.box(DARK, [9.75, 2, z - 0.1], [10, 2.35, z + 0.45], { bevel: 0 });
  }
  // Lamps on the near castings.
  for (const x of [0.25, 9.25]) {
    kit.part(
      `led:${x < 5 ? "left" : "right"}`,
      [x + 0.25, 4.6, 5],
      (led) => led.box(light, [x, 4.4, 4.9], [x + 0.5, 4.75, 5], { glow: true, bevel: 0 }),
      { period: 1.2 },
    );
  }
});
