/** An armoured barrier: beacon pylons, courses of blast bricks and a scanning beam. */
import { DARK, METAL, model, shade } from "./kit.ts";

export const firewall = model([11, 9, 3], (kit, { body, accent, light }) => {
  kit.box(DARK, [0, 0, 0.1], [11, 0.8, 2.9], { bevel: 0.25 });
  // Bricks, staggered, in two tones.
  kit.box(shade(body, -0.55), [1.6, 0.7, 0.8], [9.4, 7, 2], { bevel: 0 });
  for (let course = 0; course < 5; course++) {
    const y = 0.85 + course * 1.24;
    const offset = course % 2 ? 1.3 : 0;
    for (let i = -1; i < 4; i++) {
      const from = Math.max(1.75, 1.75 + i * 2.6 + offset);
      const to = Math.min(9.25, 1.75 + (i + 1) * 2.6 + offset - 0.16);
      if (to - from < 0.4) continue;
      kit.box((i + course) % 3 === 0 ? shade(body, 0.2) : body, [from, y, 0.55], [to, y + 1.08, 2.35], { bevel: 0.22 });
    }
  }
  kit.box(accent, [1.6, 7.05, 0.5], [9.4, 7.75, 2.4], { bevel: 0.2 });
  for (let i = 0; i < 4; i++) kit.box(accent, [2.2 + i * 1.85, 7.65, 0.7], [3.3 + i * 1.85, 8.3, 2.2], { bevel: 0.18 });

  // The warning panel.
  kit.box(METAL, [3.6, 2.2, 2.1], [7.4, 5.6, 2.65], { bevel: 0.2 });
  kit.box(DARK, [3.85, 2.45, 2.5], [7.15, 5.35, 2.72], { bevel: 0.08 });
  kit.screen("main", light, [5.5, 3.9, 2.74], 3, 2.6);

  for (const [x, name] of [
    [0.15, "left"],
    [9.15, "right"],
  ] as const) {
    const mid = x + 0.85;
    kit.box(accent, [x, 0.6, 0.15], [x + 1.7, 7.6, 2.85], { bevel: 0.35 });
    kit.box(METAL, [x - 0.1, 7.3, 0.1], [x + 1.8, 7.85, 2.9], { bevel: 0.18 });
    for (let i = 0; i < 4; i++)
      kit.box(DARK, [x + 0.35, 1.5 + i * 0.55, 2.8], [x + 1.35, 1.8 + i * 0.55, 2.92], { bevel: 0 });
    kit.box(light, [x + 0.65, 4.2, 2.8], [x + 1.05, 6.6, 2.93], { glow: true, bevel: 0 });
    kit.cylinder(DARK, [mid, 8.05, 1.5], 0.65, 0.45, { sides: 10 });
    kit.ball(shade(body, -0.3), [mid, 8.35, 1.5], 0.55);
    kit.part(
      `led:${name}`,
      [mid, 8.4, 1.5],
      (led) => led.ball(shade(light, 0.2), [mid, 8.4, 1.5], 0.6, { glow: true }),
      {
        period: 1,
      },
    );
  }

  // A beam that sweeps the face of the wall.
  kit.part(
    "bob:scanner",
    [5.5, 4, 2.6],
    (beam) => {
      beam.box(light, [1.85, 3.93, 2.72], [9.15, 4.07, 2.86], { glow: true, bevel: 0 });
      for (const x of [1.75, 8.85]) beam.box(METAL, [x, 3.75, 2.5], [x + 0.4, 4.25, 2.98], { bevel: 0.08 });
    },
    { amplitude: 2.4 },
  );
});
