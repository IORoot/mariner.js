/** A machine within a machine: an open cage with a smaller one floating inside. */
import { DARK, METAL, model, shade } from "./kit.ts";

export const vm = model([8, 8, 8], (kit, { body, accent, light }) => {
  kit.box(DARK, [0.2, 0, 0.2], [7.8, 0.6, 7.8], { bevel: 0.25 });
  kit.box(accent, [0.8, 0.5, 0.8], [7.2, 0.9, 7.2], { bevel: 0.15 });
  kit.ring(light, [4, 0.95, 4], 2.5, 0.12, { glow: true });
  // The cage: posts, top rails and corner blocks.
  for (const x of [0.25, 7.15]) {
    for (const z of [0.25, 7.15]) {
      kit.box(body, [x, 0.5, z], [x + 0.6, 7.6, z + 0.6], { bevel: 0.2 });
      kit.box(METAL, [x - 0.15, 7.1, z - 0.15], [x + 0.75, 8, z + 0.75], { bevel: 0.2 });
      kit.box(METAL, [x - 0.15, 0.4, z - 0.15], [x + 0.75, 1.2, z + 0.75], { bevel: 0.2 });
    }
    kit.box(body, [x, 7.25, 0.8], [x + 0.6, 7.75, 7.2]);
    kit.box(body, [0.8, 7.25, x], [7.2, 7.75, x + 0.6]);
  }

  // The guest, hovering in the middle.
  kit.part(
    "bob:guest",
    [4, 3.5, 4],
    (guest) => {
      guest.box(body, [2, 2, 2], [6, 5.6, 5.8], { bevel: 0.4 });
      guest.box(accent, [2.4, 5.4, 2.4], [5.6, 5.9, 5.4], { bevel: 0.15 });
      guest.box(DARK, [2.4, 2.4, 5.6], [5.6, 5.2, 5.95]);
      guest.screen("main", light, [4, 4.15, 5.97], 2.8, 1.7);
      for (let i = 0; i < 3; i++)
        guest.box(light, [2.7 + i * 0.6, 2.65, 5.9], [3.1 + i * 0.6, 3, 6], { glow: true, bevel: 0 });
      for (let i = 0; i < 4; i++) guest.box(DARK, [5.9, 2.8 + i * 0.6, 2.6], [6.05, 3.1 + i * 0.6, 5.2], { bevel: 0 });
    },
    { amplitude: 0.45, carriesIcons: true },
  );
});
