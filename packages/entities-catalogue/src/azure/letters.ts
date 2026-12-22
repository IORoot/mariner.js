/** Capital letters for `slab` about `z`, `HIGH` high from `[0, 0]`, for the products known by one. */
type Points = [number, number][];

const [WIDE, HIGH, STROKE] = [2.7, 4.2, 0.85];

/** The outline with every corner cut, which makes an S of a 5. */
const cut = (outline: Points, by: number): Points =>
  outline.flatMap(([x, y], i) => {
    const towards = ([u, v]: [number, number]): [number, number] => {
      const share = by / Math.hypot(u - x, v - y);
      return [x + (u - x) * share, y + (v - y) * share];
    };
    return [towards(outline.at(i - 1)!), towards(outline[(i + 1) % outline.length]!)];
  });

export const S = (() => {
  const [low, high] = [(HIGH - STROKE) / 2, (HIGH + STROKE) / 2];
  const outline: Points = [
    [0, 0],
    [WIDE, 0],
    [WIDE, high],
    [STROKE, high],
    [STROKE, HIGH - STROKE],
    [WIDE, HIGH - STROKE],
    [WIDE, HIGH],
    [0, HIGH],
    [0, low],
    [WIDE - STROKE, low],
    [WIDE - STROKE, STROKE],
    [0, STROKE],
  ];
  return cut(outline, 0.35);
})();

/** Its ring is slit at the corner, where the tail covers it. */
export const Q: Points = [
  [WIDE - 0.55, 0],
  [WIDE, 0.55],
  [WIDE, HIGH - 0.6],
  [WIDE - 0.6, HIGH],
  [0.6, HIGH],
  [0, HIGH - 0.6],
  [0, 0.6],
  [0.6, 0],
  [WIDE - 0.56, 0],
  [WIDE - STROKE - 0.01, STROKE],
  [STROKE, STROKE],
  [STROKE, HIGH - STROKE],
  [WIDE - STROKE, HIGH - STROKE],
  [WIDE - STROKE, STROKE],
];

export const L: Points = [
  [0, 0],
  [2.3, 0],
  [2.3, STROKE],
  [STROKE, STROKE],
  [STROKE, HIGH],
  [0, HIGH],
];

/** Its ring is slit at the corner. */
export const D: Points = [
  [0, 0],
  [WIDE - 1, 0],
  [WIDE, 1],
  [WIDE, HIGH - 1],
  [WIDE - 1, HIGH],
  [0, HIGH],
  [0, 0.01],
  [STROKE, STROKE],
  [STROKE, HIGH - STROKE],
  [WIDE - 1.2, HIGH - STROKE],
  [WIDE - STROKE, HIGH - 1.2],
  [WIDE - STROKE, 1.2],
  [WIDE - 1.2, STROKE],
  [STROKE, STROKE - 0.01],
];

export const N: Points = [
  [0, 0],
  [STROKE, 0],
  [STROKE, 2.5],
  [WIDE - STROKE, 0],
  [WIDE, 0],
  [WIDE, HIGH],
  [WIDE - STROKE, HIGH],
  [WIDE - STROKE, HIGH - 2.5],
  [STROKE, HIGH],
  [0, HIGH],
];

/** A letter moved to stand at `[x, y]`. */
export const letter = (outline: Points, x: number, y: number): Points => outline.map(([u, v]) => [u + x, v + y]);
