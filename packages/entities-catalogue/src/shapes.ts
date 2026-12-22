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

/** An outline drawn in by `by` all round: the white face of a flat symbol, on its coloured edge. */
export const inset = (outline: Outline, by: number): Outline => {
  const from = (i: number) => outline.at(i % outline.length)!;
  const area = outline.reduce((sum, [x, y], i) => sum + x * from(i + 1)[1] - from(i + 1)[0] * y, 0);
  /** Which way is in from the edge that starts at a point. */
  const inwards = (i: number): [number, number] => {
    const [[x0, y0], [x1, y1]] = [from(i), from(i + 1)];
    const length = Math.hypot(x1 - x0, y1 - y0) * Math.sign(area);
    return [(y0 - y1) / length, (x1 - x0) / length];
  };
  return outline.map(([x, y], i) => {
    const [[ax, ay], [bx, by_]] = [inwards(i - 1 < 0 ? outline.length - 1 : i - 1), inwards(i)];
    const reach = by / (1 + ax * bx + ay * by_);
    return [x + (ax + bx) * reach, y + (ay + by_) * reach];
  });
};

/** An outline with a hole in it, as one: a hairline joins the first points of the two. */
export const frame = (outer: Outline, hole: Outline): Outline => [
  ...outer,
  outer[0]!,
  hole[0]!,
  ...hole.slice(1).reverse(),
  hole[0]!,
];

/** Points along part of a circle, `from` and `to` in degrees, anticlockwise from the right. A whole turn is a disc. */
export const arc = (x: number, y: number, radius: number, from = 0, to = 360): Outline => {
  const steps = Math.ceil(Math.abs(to - from) / 15);
  const points = Math.abs(to - from) === 360 ? steps : steps + 1;
  return Array.from({ length: points }, (_, i) => {
    const angle = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
  });
};
