/** A conveyor carrying a line of envelopes, lamps at each end. */
import { DARK, METAL, model, shade } from "./kit.ts";

export const queue = model([14, 5, 5], (kit, { body, accent, light }) => {
  for (const x of [0.6, 12.6]) kit.box(DARK, [x, 0, 0.3], [x + 0.8, 0.6, 4.7]);
  kit.box(accent, [0.3, 0.4, 0.5], [13.7, 1.3, 4.5], { bevel: 0.3 });
  kit.box(DARK, [0.6, 1.2, 0.7], [13.4, 1.55, 4.3]);
  for (let i = 0; i < 9; i++) kit.cylinder(METAL, [1.2 + i * 1.45, 1.5, 2.5], 0.3, 3.8, { axis: "z", sides: 8 });
  for (const z of [0.2, 4.4]) kit.box(METAL, [0.2, 1.1, z], [13.8, 1.75, z + 0.4]);
  for (const x of [1.5, 6.2, 10.9]) kit.box(light, [x, 0.7, 4.45], [x + 1.6, 1, 4.58], { glow: true, bevel: 0 });

  // The messages: envelopes standing on the belt, hopping forward in turn.
  [0.5, 5.25, 10].forEach((x, i) => {
    kit.part(
      `bob:message${i}`,
      [x + 1.75, 3.2, 2.5],
      (message) => {
        message.box(body, [x, 2, 1.2], [x + 3.5, 4.7, 3.8], { bevel: 0.3 });
        message.prism(
          shade(body, 0.45),
          [
            [x + 0.2, 4.5],
            [x + 3.3, 4.5],
            [x + 1.75, 3],
          ],
          3.75,
          3.95,
          { bevel: 0.05 },
        );
        message.prism(
          shade(body, 0.45),
          [
            [x + 0.2, 1.4],
            [x + 3.3, 1.4],
            [x + 1.75, 2.6],
          ],
          4.7,
          5,
          { axis: "y", bevel: 0.05 },
        );
        message.box(accent, [x + 1.4, 2.7, 3.75], [x + 2.1, 3.3, 4.05]);
      },
      { amplitude: 0.25, carriesIcons: i === 1 },
    );
  });
});
