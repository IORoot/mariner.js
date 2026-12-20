/** A network switch: a long, low unit with two rows of ports and their lamps. */
import { DARK, METAL, model, shade } from "./kit.ts";

export const networkSwitch = model([14, 4, 6], (kit, { body, accent, light }) => {
  for (const x of [0.8, 12.2]) for (const z of [0.5, 4.5]) kit.box(DARK, [x, 0, z], [x + 1, 0.5, z + 1]);
  kit.box(body, [0.4, 0.4, 0.3], [13.6, 3.6, 5.4], { bevel: 0.4 });
  // Rack ears at the front corners.
  for (const x of [0, 13.4]) {
    kit.box(METAL, [x, 0.4, 5], [x + 0.6, 3.6, 5.7]);
    for (const y of [1, 2.9]) kit.cylinder(DARK, [x + 0.3, y, 5.75], 0.18, 0.15, { axis: "z", sides: 6, bevel: 0 });
  }
  // Two rows of six ports, each with a plug socket.
  kit.box(DARK, [1, 0.7, 5.2], [13, 3.3, 5.6]);
  for (let i = 0; i < 6; i++) {
    const x = 1.3 + i * 1.95;
    for (const y of [0.9, 2.15]) {
      kit.box(METAL, [x, y, 5.45], [x + 1.45, y + 0.8, 5.75], { bevel: 0.08 });
      kit.box(DARK, [x + 0.25, y + 0.12, 5.7], [x + 1.2, y + 0.55, 5.8], { bevel: 0 });
    }
  }
  // Traffic arrows on the roof, and vents on the right end.
  kit.box(accent, [1.6, 3.5, 0.9], [12.4, 3.75, 4.8]);
  for (const [z, from, to] of [
    [1.9, 3, 11],
    [3.7, 11, 3],
  ] as const) {
    const way = Math.sign(to - from);
    kit.box(METAL, [Math.min(from, to - way), 3.7, z - 0.25], [Math.max(from, to - way), 3.9, z + 0.25], { bevel: 0 });
    kit.prism(
      METAL,
      [
        [to - way * 1.2, z - 0.75],
        [to + way * 0.4, z],
        [to - way * 1.2, z + 0.75],
      ],
      3.7,
      4,
      { axis: "y", bevel: 0 },
    );
  }
  for (let i = 0; i < 4; i++) kit.box(DARK, [13.5, 1.1 + i * 0.55, 1], [13.66, 1.4 + i * 0.55, 4.4], { bevel: 0 });
  // Port lamps, blinking in two sets.
  for (const set of [0, 1]) {
    kit.part(
      `led:ports${set}`,
      [7, 3.2, 5.7],
      (led) => {
        for (let i = set; i < 12; i += 2) {
          const x = 1.3 + Math.floor(i / 2) * 1.95 + (i % 2) * 0.85;
          led.box(light, [x, 3.02, 5.5], [x + 0.55, 3.3, 5.8], { glow: true, bevel: 0 });
        }
      },
      { period: 0.55 + set * 0.3 },
    );
  }
});
