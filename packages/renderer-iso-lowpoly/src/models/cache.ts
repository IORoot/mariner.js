/** A flat, fast store with a lightning bolt charging over it. */
import { DARK, METAL, model, shade } from "./kit.ts";

const BOLT = [
  [5.6, 18],
  [10.6, 18],
  [7.4, 12.6],
  [10.8, 12.6],
  [2.6, 3.8],
  [5, 10.6],
  [1.6, 10.6],
] as const;

export const cache = model([12, 18, 6], (kit, { body, accent, light }) => {
  const oval = { scale: [1, 1, 0.5] as const, sides: 24 };
  kit.cylinder(DARK, [6, 0.35, 3], 6, 0.7, oval);
  kit.cylinder(body, [6, 1.45, 3], 5.6, 1.7, { ...oval, bevel: 0.4 });
  kit.cylinder(accent, [6, 2.4, 3], 5.1, 0.4, oval);
  kit.cylinder(shade(body, 0.3), [6, 2.7, 3], 4.4, 0.3, oval);
  kit.ring(light, [6, 2.9, 3], 2.2, 0.15);
  // Busy lamps round the front, flickering fast.
  const lamps = [2.4, 4, 7.4, 9].map((x) => ({ x, z: 3 + 0.5 * Math.sqrt(5.6 ** 2 - (x + 0.3 - 6) ** 2) }));
  for (const { x, z } of lamps) kit.box(DARK, [x - 0.1, 0.95, z - 0.4], [x + 0.7, 1.95, z + 0.05]);
  kit.part(
    "led:drum",
    [6, 1.45, 6],
    (led) => {
      for (const { x, z } of lamps)
        led.box(light, [x + 0.1, 1.2, z - 0.1], [x + 0.5, 1.7, z + 0.15], { glow: true, bevel: 0 });
    },
    { period: 0.45 },
  );
  kit.part(
    "bob:bolt",
    [6, 10, 3],
    (bolt) => {
      bolt.prism(light, BOLT, 2.1, 3.9, { bevel: 0.35 });
      bolt.prism(shade(light, -0.3), BOLT, 1.8, 2.3, { bevel: 0.05 });
    },
    { amplitude: 0.35 },
  );
});
