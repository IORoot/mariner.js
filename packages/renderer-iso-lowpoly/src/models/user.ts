/** A person with a headset: head and shoulders, breathing. */
import { DARK, METAL, model, shade } from "./kit.ts";

export const user = model([10, 13, 6], (kit, { body, accent, light }) => {
  kit.box(DARK, [0.4, 0, 0.6], [9.6, 0.6, 5.4], { bevel: 0.25 });
  // Shoulders and chest.
  // Sloping shoulders, then a collar.
  kit.lathe(
    accent,
    [5, 0, 3],
    [
      [0, 0.5],
      [5, 0.5],
      [4.9, 2.6],
      [4.2, 4.1],
      [2.6, 5.2],
      [0, 5.5],
    ],
    {
      sides: 20,
      scale: [1, 1, 0.5],
    },
  );
  kit.cylinder(shade(accent, 0.4), [5, 5.35, 3], 1.6, 0.6, { sides: 12 });
  kit.box(body, [4, 5.2, 2], [6, 6.5, 4], { bevel: 0.3 });
  kit.part("led:badge", [7, 3.1, 5.4], (led) => led.box(light, [6.4, 2.7, 5], [7.6, 3.5, 5.7], { glow: true }), {
    period: 2,
  });

  kit.part(
    "bob:head",
    [5, 9, 3],
    (head) => {
      head.box(body, [2.3, 6.2, 0.6], [7.7, 11.8, 5.4], { bevel: 1.7 });
      const hair = shade("#b06a3b", -0.25);
      head.box(hair, [2.1, 10.2, 0.4], [7.9, 12.4, 5.5], { bevel: 0.9 });
      head.box(hair, [2.2, 7.5, 0.3], [7.8, 10.8, 2.4], { bevel: 0.8 });
      for (const x of [3.6, 5.8]) head.box(DARK, [x, 8.8, 5.25], [x + 0.6, 9.6, 5.5], { bevel: 0.1 });
      head.box(shade(body, -0.35), [4.2, 7.4, 5.25], [5.8, 7.75, 5.45], { bevel: 0.08 });
      // The headset.
      for (const x of [1.5, 7.5]) head.box(METAL, [x, 8, 2.1], [x + 1, 10.2, 3.9], { bevel: 0.35 });
      head.ring(METAL, [5, 9.5, 3], 3.2, 0.25, { axis: "z", arc: Math.PI });
      head.box(METAL, [1.7, 7.4, 3.3], [2.1, 8.2, 5.6]);
      head.box(light, [1.7, 7.3, 5.3], [3.3, 7.75, 5.9], { glow: true });
    },
    { amplitude: 0.2 },
  );
});
