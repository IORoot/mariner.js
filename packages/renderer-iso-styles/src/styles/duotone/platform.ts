/** A platform: a raised deck of the same paint, on a dark skid, with marked corners. */
import type { Kit } from "../../kit.ts";
import { mix } from "../../mix.ts";
import { stripes } from "./parts.ts";

export const platform = (kit: Kit, width: number, depth: number, height: number, colour: string, dark: string) => {
  // The skid: a dark line all round its foot, which tells one deck from the next.
  kit.box(dark, [0, 0, 0], [width, Math.min(0.3, height / 3), depth], { bevel: 0 });
  kit.box(colour, [0.08, 0.2, 0.08], [width - 0.08, height - 0.01, depth - 0.08], { bevel: 0.12 });
  if (width < 6 || depth < 6) return;
  // A painted walkway line just in from the edge.
  const paint = mix(colour, dark, 0.3);
  const line = (x0: number, z0: number, x1: number, z1: number) =>
    kit.box(paint, [x0, height - 0.1, z0], [x1, height, z1], { bevel: 0 });
  line(0.8, 0.8, width - 0.8, 1);
  line(0.8, depth - 1, width - 0.8, depth - 0.8);
  line(0.8, 1, 1, depth - 1);
  line(width - 1, 1, width - 0.8, depth - 1);
  // Dark corner plates.
  for (const [x, sx] of [
    [0.1, 1],
    [width - 0.1, -1],
  ] as const) {
    for (const [z, sz] of [
      [0.1, 1],
      [depth - 0.1, -1],
    ] as const) {
      const plate = (w: number, d: number) =>
        kit.box(
          dark,
          [Math.min(x, x + sx * w), height - 0.1, Math.min(z, z + sz * d)],
          [Math.max(x, x + sx * w), height + 0.005, Math.max(z, z + sz * d)],
          { bevel: 0 },
        );
      plate(2, 0.45);
      plate(0.45, 2);
    }
  }
  if (height >= 0.6) stripes(kit, dark, 1.2, 0.25, Math.min(width - 1.2, 9), height - 0.12, depth - 0.08, 0.55);
};
