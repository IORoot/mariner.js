/** A desktop computer: a monitor on its stand, keyboard and mouse. */
import { DARK, METAL, model, shade } from "./kit.ts";

export const client = model([10, 10, 8], (kit, { body, accent, light }) => {
  // Stand.
  kit.box(accent, [2.8, 0, 0.3], [7.2, 0.5, 3.4], { bevel: 0.2 });
  kit.box(METAL, [4.1, 0.4, 1], [5.9, 2.6, 1.8]);
  // Monitor.
  kit.box(body, [0, 2.2, 1.2], [10, 10, 2.8], { bevel: 0.45 });
  kit.box(accent, [1.5, 3.5, 0.6], [8.5, 8.6, 1.4], { bevel: 0.3 });
  kit.box(DARK, [0.6, 2.9, 2.6], [9.4, 9.4, 3]);
  kit.screen("main", light, [5, 6.15, 3.02], 8.2, 5.9);
  kit.part(
    "led:power",
    [8.6, 2.55, 2.9],
    (led) => led.box(light, [8.2, 2.4, 2.7], [9, 2.75, 2.95], { glow: true, bevel: 0 }),
    {
      period: 2.5,
    },
  );
  // Keyboard and mouse.
  kit.box(body, [0.6, 0, 4.8], [7.6, 0.7, 7.8], { bevel: 0.2 });
  for (let row = 0; row < 3; row++) {
    for (let key = 0; key < 7; key++) {
      const [x, z] = [1 + key * 0.91, 5.15 + row * 0.82];
      kit.box(accent, [x, 0.65, z], [x + 0.7, 0.9, z + 0.62], { bevel: 0 });
    }
  }
  kit.box(body, [8.2, 0, 5.4], [9.7, 0.9, 7.6], { bevel: 0.4 });
  kit.box(light, [8.85, 0.85, 5.7], [9.05, 0.95, 6.3], { glow: true, bevel: 0 });
});
