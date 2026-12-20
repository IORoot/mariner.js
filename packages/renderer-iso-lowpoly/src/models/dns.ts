/** A signpost of names, each board pointing somewhere. */
import { DARK, METAL, model, shade } from "./kit.ts";

export const dns = model([10, 12, 3], (kit, { body, accent, light }) => {
  kit.box(DARK, [2.5, 0, 0], [7.5, 0.7, 3], { bevel: 0.25 });
  kit.box(accent, [3.3, 0.6, 0.2], [6.7, 1.2, 2.2]);
  kit.cylinder(METAL, [5, 6, 0.9], 0.65, 10.6, { sides: 8 });
  kit.cylinder(DARK, [5, 11.3, 0.9], 0.75, 0.5, { sides: 8 });
  kit.part(
    "led:top",
    [5, 11.75, 0.9],
    (led) => led.ball(light, [5, 11.55, 0.9], 0.7, { glow: true, scale: [1, 0.6, 1] }),
    {
      period: 1.6,
    },
  );
  // Upper board to the right, lower to the left.
  kit.prism(
    body,
    [
      [1.6, 7.5],
      [8.4, 7.5],
      [10, 9.25],
      [8.4, 11],
      [1.6, 11],
    ],
    1.2,
    2.8,
    { bevel: 0.2 },
  );
  kit.prism(
    shade(body, -0.15),
    [
      [8.4, 2.8],
      [1.6, 2.8],
      [0, 4.55],
      [1.6, 6.3],
      [8.4, 6.3],
    ],
    1.2,
    2.8,
    { bevel: 0.2 },
  );
  for (const [x, y] of [
    [2.4, 9.7],
    [2.4, 8.5],
  ] as const) {
    kit.box(METAL, [x, y, 2.7], [x + (y > 9 ? 5.4 : 3.8), y + 0.55, 2.95], { bevel: 0 });
  }
  kit.box(DARK, [2, 3.4, 2.65], [8, 5.7, 2.92]);
  kit.screen("main", light, [5, 4.55, 2.95], 5.4, 1.8);
});
