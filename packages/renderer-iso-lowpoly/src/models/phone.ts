/** A smartphone standing in its dock, a notification waiting. */
import { DARK, METAL, model, shade } from "./kit.ts";

export const phone = model([6, 11, 2], (kit, { body, accent, light }) => {
  kit.box(accent, [0, 0, 0], [6, 0.9, 2], { bevel: 0.3 });
  kit.box(body, [0.3, 0.6, 0.35], [5.7, 11, 1.65], { bevel: 0.55 });
  kit.box(DARK, [0.6, 1.2, 1.45], [5.4, 10.45, 1.85], { bevel: 0.15 });
  kit.screen("main", light, [3, 5.85, 1.87], 4.3, 7.7);
  kit.box(METAL, [2.2, 10, 1.8], [3.8, 10.2, 1.9], { bevel: 0 });
  kit.box(METAL, [2, 1.4, 1.8], [4, 1.65, 1.9], { bevel: 0 });
  // Side buttons and the camera.
  for (const [y, length] of [
    [7.8, 1.4],
    [6, 1],
  ] as const)
    kit.box(METAL, [5.6, y, 0.7], [5.95, y + length, 1.3]);
  kit.cylinder(DARK, [1.4, 9.7, 0.3], 0.55, 0.25, { axis: "z", sides: 10 });
  kit.part("led:notice", [5.2, 10.6, 1.7], (led) => led.ball(light, [5.25, 10.45, 1.55], 0.45, { glow: true }), {
    period: 1.1,
  });
});
