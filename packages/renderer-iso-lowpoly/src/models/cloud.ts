/** A puffy cloud hovering over its emitter pad, with data rising into it. */
import { DARK, METAL, model, shade } from "./kit.ts";

/** Where each puff sits and how big it is; all are squashed to the model's depth. */
const PUFFS = [
  [3.4, 6.2, 2.6],
  [6.6, 7.9, 3.3],
  [10.4, 8.45, 3.2],
  [12.9, 6.6, 2.8],
  [8.4, 6.3, 3],
  [1.9, 5.5, 1.8],
  [14.1, 5.7, 1.8],
] as const;

export const cloud = model([16, 12, 4], (kit, { body, accent, light }) => {
  // The pad, with a glowing ring and lamps.
  kit.box(DARK, [4.5, 0, 0.2], [11.5, 0.6, 3.8], { bevel: 0.25 });
  kit.box(METAL, [5.2, 0.5, 0.5], [10.8, 1, 3.5], { bevel: 0.2 });
  kit.ring(light, [8, 1.05, 2], 1.25, 0.14, { glow: true });
  kit.cylinder(accent, [8, 1.15, 2], 0.8, 0.4);
  [5.2, 6.1, 9.45, 10.35].forEach((x, i) => {
    kit.part(
      `led:pad${i}`,
      [x + 0.2, 0.35, 3.8],
      (led) => led.box(light, [x, 0.18, 3.72], [x + 0.45, 0.5, 3.9], { glow: true, bevel: 0 }),
      { period: 0.8 + i * 0.3 },
    );
  });
  [
    [7.4, 1.7],
    [8.3, 2.5],
    [8.7, 1.8],
  ].forEach(([x, y], i) => {
    kit.part(
      `bob:data${i}`,
      [x!, y!, 2],
      (bit) => bit.box(light, [x! - 0.25, y! - 0.25, 1.75], [x! + 0.25, y! + 0.25, 2.25], { glow: true }),
      { amplitude: 0.45 },
    );
  });

  // Icons go on the cloud and bob with it.
  kit.part(
    "bob:cloud",
    [8, 7, 2],
    (puffs) => {
      for (const [x, y, r] of PUFFS) puffs.ball(body, [x, y, 2], r, { scale: [1, 1, Math.min(1, 1.85 / r)] });
      puffs.box(shade(body, -0.12), [2.2, 3.7, 0.5], [13.8, 5.8, 3.5], { bevel: 0.9 });
      puffs.box(accent, [4, 3.4, 0.9], [12, 3.9, 3.1], { bevel: 0.2 });
      puffs.box(light, [4.5, 3.3, 1.4], [11.5, 3.45, 2.6], { glow: true, bevel: 0 });
      // Hardware set into the front: a readout and a bank of lamps.
      puffs.box(METAL, [5.2, 4.7, 3.3], [9.8, 7.9, 3.85], { bevel: 0.25 });
      puffs.screen("main", light, [7.5, 6.3, 3.87], 4, 2.6);
      puffs.box(accent, [10.3, 4.9, 3.3], [12.3, 6.6, 3.75], { bevel: 0.15 });
      for (let i = 0; i < 3; i++) {
        const x = 10.55 + i * 0.55;
        puffs.part(
          `led:face${i}`,
          [x + 0.17, 5.75, 3.8],
          (led) => led.box(light, [x, 5.5, 3.7], [x + 0.35, 6, 3.86], { glow: true, bevel: 0 }),
          { period: 0.6 + i * 0.25 },
        );
      }
    },
    { amplitude: 0.25, carriesIcons: true },
  );
});
