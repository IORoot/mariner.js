/** A small brush for writing voxel skins in code (the format is renderer-iso-pixel's `VoxelSkin`). */

/** "b" body, "a" accent, "l" light, "." empty. */
export type Key = "b" | "a" | "l" | ".";

/** One unit, or a range of them including both ends. */
export type Span = number | readonly [number, number];

export interface Skin {
  readonly colours: Readonly<Record<string, string>>;
  readonly layers: readonly (readonly string[])[];
}

const range = (span: Span) => {
  const [from, to] = typeof span === "number" ? [span, span] : span;
  return Array.from({ length: to - from + 1 }, (_, n) => from + n);
};

/**
 * An empty grid to paint into. `x` runs rightwards, `y` from the back to the
 * front and `z` upwards. Later strokes paint over earlier ones.
 */
export const voxels = (width: number, depth: number, height: number) => {
  const cells = range([1, height]).map(() => range([1, depth]).map(() => range([1, width]).map((): Key => ".")));
  const brush = {
    /** Fills a box, or those of its units that `when` accepts. */
    paint(key: Key, xs: Span, ys: Span, zs: Span, when: (x: number, y: number, z: number) => boolean = () => true) {
      for (const z of range(zs)) {
        for (const y of range(ys)) {
          for (const x of range(xs)) if (when(x, y, z)) cells[z]![y]![x] = key;
        }
      }
      return brush;
    },
    skin: (): Skin => ({
      colours: { b: "body", a: "accent", l: "light" },
      layers: cells.map((layer) => layer.map((row) => row.join(""))),
    }),
  };
  return brush;
};

/** Whether the unit at `x`, `y` lies in the ellipse that fills this rectangle. */
export const round = (x: number, y: number, left: number, back: number, width: number, depth: number) =>
  ((x + 0.5 - left - width / 2) / (width / 2)) ** 2 + ((y + 0.5 - back - depth / 2) / (depth / 2)) ** 2 <= 1.05;
