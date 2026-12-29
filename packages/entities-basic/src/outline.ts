/** Flat outlines, for whatever is cut out of a sheet: the flat shapes here, and the catalogue's symbols. */

/** Its corners, `[x, y]`, in order round it. */
export type Outline = readonly (readonly [number, number])[];

/** A line `width` thick through these points, with sharp corners. */
export const along = (width: number, points: Outline): Outline => {
  const side = (way: 1 | -1) =>
    points.map(([x, y], i): [number, number] => {
      const directions = [i - 1, i].flatMap((from) => {
        const [a, b] = [points[from], points[from + 1]];
        if (!a || !b) return [];
        const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
        return [[(a[1] - b[1]) / length, (b[0] - a[0]) / length] as const];
      });
      const [first, second = first] = directions as [readonly [number, number], (readonly [number, number])?];
      // How far out the two sides meet, no further than twice the half width.
      const reach = Math.min(2, 2 / Math.max(0.01, 1 + first[0] * second[0] + first[1] * second[1])) * (width / 2);
      return [x + ((first[0] + second[0]) / 2) * reach * way, y + ((first[1] + second[1]) / 2) * reach * way];
    });
  return [...side(1), ...side(-1).reverse()];
};
