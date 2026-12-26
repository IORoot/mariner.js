/** Shapes more than one product is made from. The outlines are `[x, y]` points for `slab` about `z`. */
import type { Brush, Point } from "@mariner/renderer-three-base/brush";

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

/** Points `[x, y, z]` round a circle at any tilt, `normal` being the way it faces: for `hoop`, and for things on it. */
const circle = ([x, y, z]: Point, radius: number, normal: Point, count: number): Point[] => {
  const [a, b, c] = normal.map((n) => n / Math.hypot(...normal)) as [number, number, number];
  // Two directions across the circle: one level, one square to it.
  const level = Math.hypot(a, c) || 1;
  const [ux, uz] = a || c ? [c / level, -a / level] : [1, 0];
  const [vx, vy, vz] = [b * uz, c * ux - a * uz, -b * ux];
  return Array.from({ length: count }, (_, i) => {
    const [across, up] = [Math.cos((i / count) * 2 * Math.PI) * radius, Math.sin((i / count) * 2 * Math.PI) * radius];
    return [x + ux * across + vx * up, y + vy * up, z + uz * across + vz * up];
  });
};

/** A ring at any tilt, which `Brush.ring` can't be: an orbit, or a line drawn round a globe. */
export const hoop = (brush: Brush, colour: string, centre: Point, radius: number, thickness: number, normal: Point) => {
  const points = circle(centre, radius, normal, 28);
  for (const [i, point] of points.entries()) brush.beam(colour, point, points[(i + 1) % points.length]!, thickness);
};

/**
 * A shipping container: a case with upright bars proud of its front and right
 * faces, `front` and `right` of them. Its corner is `max`, bars included.
 */
export const container = (
  brush: Brush,
  { walls, bars }: { readonly walls: string; readonly bars: string },
  min: Point,
  max: Point,
  { front, right }: { readonly front: number; readonly right: number },
) => {
  const [x1, y1, z1] = [max[0] - 0.12, max[1], max[2] - 0.12];
  brush.box(walls, min, [x1, y1, z1], { bevel: 0.06 });
  const [bottom, top] = [min[1] + 0.4, y1 - 0.4];
  const each = (count: number, from: number, to: number, draw: (from: number, to: number) => void) => {
    const step = (to - from - 0.3) / count;
    for (let i = 0; i < count; i++) draw(from + 0.3 + i * step, from + (i + 1) * step);
  };
  each(front, min[0], x1, (from, to) => brush.box(bars, [from, bottom, z1 - 0.1], [to, top, max[2]], { bevel: 0 }));
  each(right, min[2], z1, (from, to) => brush.box(bars, [x1 - 0.1, bottom, from], [max[0], top, to], { bevel: 0 }));
};

/** A star of four long points. */
export const sparkle = (x: number, y: number, radius: number): Outline =>
  Array.from({ length: 8 }, (_, i) => {
    const [angle, out] = [(i * Math.PI) / 4, i % 2 ? radius * 0.36 : radius];
    return [x + Math.cos(angle) * out, y + Math.sin(angle) * out];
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

/** An arrow going up from `[0, tail]` to `[0, tip]`, for `turned` to put in its place. */
export const arrow = (tail: number, tip: number, width: number, shaft: number, head: number): Outline => [
  [-shaft / 2, tail],
  [shaft / 2, tail],
  [shaft / 2, tip - head],
  [width / 2, tip - head],
  [0, tip],
  [-width / 2, tip - head],
  [-shaft / 2, tip - head],
];

/** An outline turned anticlockwise about `[0, 0]` by quarter turns, or parts of one, then moved to `[x, y]`. */
export const turned = (outline: Outline, quarters: number, [x, y]: readonly [number, number]): Outline => {
  const [cos, sin] = [Math.cos((quarters * Math.PI) / 2), Math.sin((quarters * Math.PI) / 2)];
  return outline.map(([u, v]) => [x + u * cos - v * sin, y + u * sin + v * cos]);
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

/** Part of a ring about `[x, y]`, between two radii; `from` and `to` as for `arc`. */
export const band = (x: number, y: number, outer: number, inner: number, from: number, to: number): Outline => [
  ...arc(x, y, outer, from, to),
  ...arc(x, y, inner, from, to).reverse(),
];

/** A round arch about `x`, its curve starting at `spring`; `outer` and `inner` are its radii. */
export const archway = (x: number, foot: number, spring: number, outer: number, inner: number): Outline => [
  ...arc(x, spring, outer, 0, 180),
  [x - outer, foot],
  [x - inner, foot],
  ...arc(x, spring, inner, 180, 0),
  [x + inner, foot],
  [x + outer, foot],
];
