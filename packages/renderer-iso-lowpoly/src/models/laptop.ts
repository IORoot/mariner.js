/** An open laptop. */
import { DARK, METAL, model, shade } from "./kit.ts";

export const laptop = model([10, 8, 8], (kit, { body, accent, light }) => {
  kit.box(body, [0, 0, 0.2], [10, 0.9, 8], { bevel: 0.3 });
  // Keys and trackpad.
  kit.box(accent, [0.7, 0.8, 1.6], [9.3, 0.98, 5.2], { bevel: 0 });
  for (let row = 0; row < 4; row++) {
    for (let key = 0; key < 9; key++) {
      const [x, z] = [0.9 + key * 0.93, 1.75 + row * 0.85];
      kit.box(DARK, [x, 0.95, z], [x + 0.72, 1.12, z + 0.65], { bevel: 0 });
    }
  }
  kit.box(METAL, [3.4, 0.82, 5.6], [6.6, 0.96, 7.4], { bevel: 0.05 });
  // The lid.
  for (const x of [1.2, 7.4]) kit.cylinder(METAL, [x + 0.7, 0.95, 0.6], 0.4, 1.4, { axis: "x", sides: 8 });
  kit.box(body, [0, 1, 0], [10, 8, 0.85], { bevel: 0.3 });
  kit.box(DARK, [0.45, 1.45, 0.6], [9.55, 7.55, 0.98]);
  kit.screen("main", light, [5, 4.5, 1], 8.5, 5.5);
  kit.part(
    "led:power",
    [8.8, 0.45, 8],
    (led) => led.box(light, [8.4, 0.3, 7.85], [9.2, 0.6, 8], { glow: true, bevel: 0 }),
    {
      period: 2.2,
    },
  );
});
