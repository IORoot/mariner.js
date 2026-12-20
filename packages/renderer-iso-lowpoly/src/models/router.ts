/** A wide router: a row of blinking ports, two antennae and a sweeping dish. */
import { DARK, METAL, model, shade } from "./kit.ts";

export const router = model([10, 10, 6], (kit, { body, accent, light }) => {
  for (const x of [0.6, 8.2]) for (const z of [0.6, 4.2]) kit.box(DARK, [x, 0, z], [x + 1.2, 0.5, z + 1.2]);
  kit.box(body, [0.3, 0.4, 0.4], [9.7, 3.2, 5.5], { bevel: 0.6 });
  kit.box(accent, [1, 3, 0.8], [9, 3.55, 4.9], { bevel: 0.2 });
  for (let i = 0; i < 5; i++) kit.box(DARK, [2.9 + i * 0.9, 3.5, 2.6], [3.4 + i * 0.9, 3.62, 4.5], { bevel: 0 });
  // Rubber bumpers round the ends.
  for (const x of [0, 9.2]) kit.box(accent, [x, 0.8, 1.2], [x + 0.8, 2.8, 4.7], { bevel: 0.3 });

  // The front: a readout and five ports, each with its lamp.
  kit.box(DARK, [0.9, 0.9, 5.3], [9.1, 2.8, 5.65]);
  kit.box(METAL, [1.05, 1.05, 5.55], [3.75, 2.65, 5.78], { bevel: 0.08 });
  kit.screen("main", light, [2.4, 1.85, 5.8], 2.4, 1.35);
  for (let port = 0; port < 5; port++) {
    const x = 4.2 + port * 0.96;
    kit.box(METAL, [x, 1.05, 5.55], [x + 0.72, 1.85, 5.78], { bevel: 0.07 });
    kit.box(DARK, [x + 0.14, 1.18, 5.72], [x + 0.58, 1.66, 5.82], { bevel: 0 });
    kit.part(
      `led:port${port}`,
      [x + 0.36, 2.3, 5.75],
      (led) => led.box(light, [x + 0.16, 2.12, 5.6], [x + 0.56, 2.5, 5.82], { glow: true, bevel: 0.08 }),
      { period: 0.5 + ((port * 3) % 5) * 0.22 },
    );
  }
  kit.box(light, [9.6, 1.6, 1.6], [9.74, 1.9, 4.3], { glow: true, bevel: 0 });

  // Antennae at the back corners.
  for (const [x, name] of [
    [1.5, "left"],
    [8.5, "right"],
  ] as const) {
    kit.cylinder(METAL, [x, 3.8, 1.4], 0.65, 0.7, { sides: 8 });
    kit.cylinder(DARK, [x, 6.4, 1.4], 0.3, 4.8, { sides: 8 });
    for (const y of [5.4, 7]) kit.cylinder(accent, [x, y, 1.4], 0.48, 0.35, { sides: 8 });
    kit.cylinder(METAL, [x, 8.9, 1.4], 0.42, 0.4, { sides: 8 });
    kit.ball(shade(light, -0.6), [x, 9.45, 1.4], 0.45);
    kit.part(`led:${name}`, [x, 9.45, 1.4], (led) => led.ball(light, [x, 9.45, 1.4], 0.52, { glow: true }), {
      period: 1.8,
    });
  }

  // The dish turning at the back, clear of the roof, where an icon goes.
  kit.cylinder(METAL, [5, 3.75, 1.2], 0.75, 0.5);
  kit.cylinder(DARK, [5, 4.7, 1.2], 0.3, 1.6, { sides: 8 });
  kit.part("dish:radar", [5, 5.6, 1.2], (dish) => {
    dish.box(METAL, [4.7, 5.3, 0.9], [5.3, 6, 1.35]);
    dish.cylinder(body, [5, 6.4, 1.1], 1.4, 0.35, { axis: "z", bevel: 0.15 });
    dish.ring(METAL, [5, 6.4, 1.3], 1.35, 0.14, { axis: "z" });
    dish.cylinder(accent, [5, 6.4, 1.3], 0.65, 0.2, { axis: "z" });
    dish.cylinder(DARK, [5, 6.4, 1.55], 0.12, 0.45, { axis: "z", sides: 6 });
    dish.ball(light, [5, 6.4, 1.72], 0.24, { glow: true });
  });
});
