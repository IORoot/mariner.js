/** A stack of storage drums with glowing seams, a readout and a turning data crown. */
import { DARK, METAL, model, shade } from "./kit.ts";

const C = 3.5;

/** A point `radius` out from the middle, `degrees` round from the front towards the right. */
const round = (degrees: number, radius: number) => {
  const angle = (degrees * Math.PI) / 180;
  return [C + radius * Math.sin(angle), C + radius * Math.cos(angle)] as const;
};

export const database = model([7, 9, 7], (kit, { body, accent, light }) => {
  kit.cylinder(DARK, [C, 0.35, C], 3.45, 0.7, { sides: 20 });
  // The dark core that shows between the drums.
  kit.cylinder(accent, [C, 3.8, C], 2.7, 6.4, { sides: 20 });
  [0.65, 2.85, 5.05].forEach((y, drum) => {
    kit.cylinder(body, [C, y + 0.85, C], 3.2, 1.7, { bevel: 0.35, sides: 20 });
    kit.cylinder(shade(body, 0.35), [C, y + 1.72, C], 2.75, 0.12, { bevel: 0.05, sides: 20 });
    if (drum < 2) kit.ring(light, [C, y + 1.95, C], 2.85, 0.13, { glow: true });
    // Vent ribs and a lamp on the right of each drum.
    for (let i = 0; i < 3; i++) {
      const [x, z] = round(62 + i * 14, 3.17);
      kit.cylinder(DARK, [x, y + 0.85, z], 0.2, 1.1, { sides: 8 });
    }
    const [x, z] = round(32, 3.2);
    kit.cylinder(METAL, [x, y + 0.85, z], 0.4, 0.3, { axis: "z", sides: 8 });
    kit.part(
      `led:drum${drum}`,
      [x, y + 0.85, z + 0.2],
      (led) => led.ball(light, [x, y + 0.85, z + 0.15], 0.24, { glow: true }),
      {
        period: 0.9 + drum * 0.35,
      },
    );
  });

  // A readout bolted across the front of the top two drums.
  kit.box(METAL, [1.7, 3.15, 6.2], [4.7, 6.35, 6.85], { bevel: 0.2 });
  kit.screen("main", light, [3.2, 4.75, 6.87], 2.4, 2.7);

  // The crown: a hub and a ring of data blocks turning round it.
  kit.cylinder(METAL, [C, 6.95, C], 2.5, 0.4, { sides: 20 });
  kit.cylinder(DARK, [C, 7.3, C], 1.9, 0.4, { sides: 20 });
  kit.cylinder(light, [C, 7.6, C], 0.8, 0.5, { glow: true });
  kit.ball(shade(light, 0.6), [C, 8.2, C], 0.6, { glow: true });
  kit.part("dish:crown", [C, 7.9, C], (crown) => {
    for (let i = 0; i < 4; i++) {
      const [x, z] = round(i * 90, 1.7);
      crown.box(i % 2 ? body : METAL, [x - 0.4, 7.45, z - 0.4], [x + 0.4, 8.7 - (i % 2) * 0.45, z + 0.4], {
        bevel: 0.15,
      });
    }
  });
});
