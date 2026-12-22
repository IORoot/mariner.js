/** The parts every laptop here is built from: a screen half that leans on its hinge, and a keyboard. */
import type { Brush } from "@mariner/renderer-three-base/brush";

type Pair = readonly [number, number];

/**
 * Lays panels on a plane through `hinge` (`[y, z]`) that leans back `lean` for
 * each unit it rises. A panel runs from `[x, up]` to `[x, up]` measured along the
 * plane, and from `behind` to `before` it.
 */
export const leaning =
  (b: Brush, [y, z]: Pair, lean: number) =>
  (colour: string, [x0, up0]: Pair, [x1, up1]: Pair, behind: number, before: number) => {
    const long = Math.hypot(1, lean);
    const at = (up: number, out: number): [number, number] => [
      z + (out - up * lean) / long,
      y + (up + out * lean) / long,
    ];
    b.slab(colour, [at(up0, behind), at(up1, behind), at(up1, before), at(up0, before)], x0, x1, "x");
  };

/** Rows of keys standing on a deck at height `y`, filling `[x, z]` to `[x, z]`, the space bar in the front row. */
export const keyboard = (
  b: Brush,
  colour: string | ((along: number) => string),
  y: number,
  [x0, z0]: Pair,
  [x1, z1]: Pair,
  columns: number,
  rows = 4,
) => {
  const [across, down] = [(x1 - x0) / columns, (z1 - z0) / rows];
  const bar = [Math.round(columns * 0.3), Math.round(columns * 0.7)] as const;
  for (let row = 0; row < rows; row++)
    for (let i = 0; i < columns; i++) {
      const space = row === rows - 1 && i === bar[0];
      const last = space ? bar[1] : i + 1;
      const [x, z] = [x0 + i * across, z0 + row * down];
      b.box(
        typeof colour === "string" ? colour : colour(i / columns),
        [x + 0.13, y - 0.05, z + 0.13],
        [x0 + last * across - 0.13, y + 0.1, z + down - 0.13],
        { bevel: 0 },
      );
      if (space) i = last - 1;
    }
};
