/** A great lambda floating over a charged pad, sparks flickering round it. */
import { DARK, METAL, model, shade } from "./kit.ts";

const GLYPH = [
  [1, 11],
  [4.9, 11],
  [8.1, 3.4],
  [9.9, 3.4],
  [9.9, 1.5],
  [6.6, 1.5],
  [4.9, 6],
  [3.2, 1.5],
  [0.1, 1.5],
  [3.4, 9.1],
  [1, 9.1],
] as const;

export const lambda = model([10, 11, 3], (kit, { body, accent, light }) => {
  kit.box(DARK, [0, 0, 0], [10, 0.6, 3], { bevel: 0.25 });
  kit.box(accent, [0.6, 0.5, 0.3], [9.4, 0.85, 2.7]);
  for (const x of [1.6, 6.6]) kit.box(light, [x, 0.8, 0.8], [x + 1.8, 0.95, 2.2], { glow: true, bevel: 0 });
  kit.part(
    "bob:glyph",
    [5, 6, 1.5],
    (glyph) => {
      glyph.prism(body, GLYPH, 0.5, 2.5, { bevel: 0.3 });
      glyph.prism(shade(body, -0.35), GLYPH, 0.2, 0.6, { bevel: 0.05 });
    },
    { amplitude: 0.3, carriesIcons: true },
  );
  [
    [0.6, 6.5],
    [8.4, 9],
  ].forEach(([x, y], i) => {
    kit.part(
      `led:spark${i}`,
      [x!, y!, 1.5],
      (spark) => {
        spark.box(light, [x! - 0.15, y! - 0.55, 1.35], [x! + 0.15, y! + 0.55, 1.65], { glow: true, bevel: 0 });
        spark.box(light, [x! - 0.55, y! - 0.15, 1.35], [x! + 0.55, y! + 0.15, 1.65], { glow: true, bevel: 0 });
      },
      { period: 0.9 + i * 0.5 },
    );
  });
});
