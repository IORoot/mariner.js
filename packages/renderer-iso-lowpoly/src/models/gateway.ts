/** An arched gate with a glowing threshold and something passing through. */
import { DARK, METAL, model, shade } from "./kit.ts";

export const gateway = model([10, 10, 4], (kit, { body, accent, light }) => {
  kit.box(DARK, [0, 0, 0], [10, 0.5, 4], { bevel: 0.2 });
  for (const x of [0, 7.8]) {
    kit.box(accent, [x, 0.4, 0.2], [x + 2.2, 1.4, 3.8], { bevel: 0.3 });
    kit.box(body, [x + 0.2, 1.2, 0.8], [x + 2, 7.4, 3.2], { bevel: 0.35 });
    kit.box(METAL, [x, 7.1, 0.5], [x + 2.2, 7.9, 3.5], { bevel: 0.2 });
    for (let i = 0; i < 3; i++)
      kit.box(DARK, [x + 0.6, 2.2 + i * 0.7, 3.1], [x + 1.6, 2.55 + i * 0.7, 3.3], { bevel: 0 });
  }
  // The arch.
  kit.prism(
    body,
    [
      [0.4, 7.8],
      [9.6, 7.8],
      [9.6, 8.6],
      [7.6, 10],
      [2.4, 10],
      [0.4, 8.6],
    ],
    0.5,
    3.5,
    { bevel: 0.3 },
  );
  kit.box(METAL, [3.2, 8.2, 3.3], [6.8, 9.6, 3.65]);
  kit.box(light, [2.9, 7.65, 0.9], [7.1, 7.85, 3.1], { glow: true, bevel: 0 });
  kit.box(light, [3, 0.45, 0.4], [7, 0.62, 3.6], { glow: true, bevel: 0 });
  for (const x of [1.1, 8.9]) {
    kit.part(
      `led:pillar${x < 5 ? "left" : "right"}`,
      [x, 4.9, 3.25],
      (led) => led.box(light, [x - 0.35, 4.6, 3.1], [x + 0.35, 6.4, 3.35], { glow: true }),
      { period: 1.3 },
    );
  }
  // The traffic: an arrow floating in the opening.
  kit.part(
    "bob:arrow",
    [5, 4.3, 3.2],
    (arrow) =>
      arrow.prism(
        light,
        [
          [2.3, 3.4],
          [5, 3.4],
          [5, 2],
          [7.7, 4.3],
          [5, 6.6],
          [5, 5.2],
          [2.3, 5.2],
        ],
        2.6,
        3.8,
      ),
    { amplitude: 0.45 },
  );
});
