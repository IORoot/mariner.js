/** A deck: a hull rim with a cream lip round a plated floor, so that each level of nesting reads. */
import type { Style } from "../../style.ts";
import { mix } from "../../themes.ts";
import {
  casing,
  CREAM,
  DARK,
  disc,
  front,
  grille,
  keys,
  leds,
  plate,
  RED,
  screen,
  shade,
  side,
  sticker,
  stroke,
  top,
} from "./parts.ts";

export const platform: Style["platform"] = (kit, { width, depth, height }, colour, shown, node) => {
  const rim = Math.min(1.2, width / 8, depth / 8);
  const square = node.platformRadius !== undefined;
  casing(kit, shade(colour, 0.5), [0.25, 0, 0.25], [width - 0.25, height * 0.45, depth - 0.25], square ? 0.01 : rim);
  casing(kit, colour, [0, height * 0.35, 0], [width, height - 0.08, depth], square ? 0.01 : rim * 1.4);
  const y = height - 0.08;
  // The lip, as four strips, then the floor inside it.
  const lip = mix(colour, CREAM, 0.72);
  for (const [a, b, c, d] of [
    [rim, 0.25, width - rim, rim * 0.75],
    [rim, depth - rim * 0.75, width - rim, depth - 0.25],
    [0.25, rim, rim * 0.75, depth - rim],
    [width - rim * 0.75, rim, width - 0.25, depth - rim],
  ] as const)
    kit.box(lip, [a, y - 0.1, b], [c, height - 0.02, d], { bevel: 0 });
  const floor = mix(colour, shown.background, 0.45);
  kit.box(floor, [rim, y - 0.1, rim], [width - rim, height - 0.01, depth - rim], { bevel: 0 });
  const deck = top(height - 0.01);
  for (let x = 12; x < width - 6; x += 12)
    stroke(
      kit,
      deck,
      [
        [x, rim],
        [x, depth - rim],
      ],
      0.01,
    );
  for (let z = 12; z < depth - 6; z += 12)
    stroke(
      kit,
      deck,
      [
        [rim, z],
        [width - rim, z],
      ],
      0.01,
    );
  for (const x of [rim * 1.6, width - rim * 1.6]) {
    for (const z of [rim * 1.6, depth - rim * 1.6]) disc(kit, lip, deck, x, z, rim * 0.22, 0.03);
  }
  for (const x of [rim * 0.6, width - rim * 0.6])
    for (const z of [rim * 0.6, depth - rim * 0.6]) disc(kit, DARK, top(height - 0.02), x, z, rim * 0.18, 0.04);
  // Fittings along the two faces that show.
  if (width < 10 || depth < 8 || height < 0.8) return;
  const [low, high] = [height * 0.45, height * 0.82];
  const face = front(depth);
  screen(kit, face, 2, height * 0.38, 5.5, height * 0.9);
  leds(kit, face, 6.5, height * 0.5, 5, 0.6, height * 0.22);
  for (let x = 11; x < width - 3; x += 7) plate(kit, RED, face, x, low, x + 0.3, high);
  if (width > 24) grille(kit, face, width - 9, height * 0.38, width - 3, height * 0.9);
  const flank = side(width);
  for (let u = -depth + 3; u < -5; u += 8) plate(kit, DARK, flank, u, low, u + 3, high);
  sticker(kit, flank, -5, height * 0.36, -2, height * 0.9);
  keys(kit, top(height), width - rim - 4.5, depth - rim * 0.72, 7, 1, Math.min(0.55, rim * 0.5));
};
