/** Outlines more than one product is made from, as `[x, y]` points for `slab` about `z`. */

type Outline = [number, number][];

/** A `>` between two heights, its point at `tip`, `reach` ahead of the ends of its arms, which are `thick` across. */
export const chevron = (tip: number, bottom: number, top: number, reach: number, thick: number): Outline => {
  const middle = (bottom + top) / 2;
  return [
    [tip - reach - thick, bottom],
    [tip - reach, bottom],
    [tip, middle],
    [tip - reach, top],
    [tip - reach - thick, top],
    [tip - thick, middle],
  ];
};

/** A cloud with a flat bottom, filling a box from `[x, y]`. */
export const puff = ([x, y]: readonly [number, number], width: number, height: number): Outline => {
  // Each bump: its middle, its radius, and the part of its circle that shows, in quarter turns.
  const bumps = [
    [0.81, 0.31, 0.19, 0.31, -1, 0.8],
    [0.52, 0.56, 0.26, 0.44, 0.1, 2],
    [0.2, 0.32, 0.2, 0.32, 1, 3],
  ] as const;
  return bumps.flatMap(([u, v, across, up, from, to]) =>
    Array.from({ length: 8 }, (_, i): [number, number] => {
      const angle = ((from + ((to - from) * i) / 7) * Math.PI) / 2;
      return [x + (u + Math.cos(angle) * across) * width, y + (v + Math.sin(angle) * up) * height];
    }),
  );
};

/** A regular hexagon with a corner upwards. */
export const hexagon = (x: number, y: number, radius: number): Outline =>
  Array.from({ length: 6 }, (_, i) => {
    const angle = ((i + 0.5) * Math.PI) / 3;
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
  });
