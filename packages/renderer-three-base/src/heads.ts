/**
 * The shapes a line can end in, as flat triangles. Each is made in its own plane first: `u` is how
 * far back from the tip, `v` how far across the line. Nothing has a negative `u`, so the shape's
 * foremost point is always on the line's end.
 */
import type { HeadShape } from "@mariner/core";

export type Flat = readonly [u: number, v: number];
export type Triangle = readonly [Flat, Flat, Flat];

/** Each shape's length and width, as multiples of a plain arrow's. Relationship markers need more room to read. */
export const HEAD_FACTORS: Readonly<Record<HeadShape, { readonly length: number; readonly width: number }>> = {
  none: { length: 0, width: 0 },
  arrow: { length: 1, width: 1 },
  open: { length: 1, width: 1 },
  triangle: { length: 1.2, width: 1.2 },
  diamond: { length: 1.8, width: 1 },
  "diamond-open": { length: 1.8, width: 1 },
  circle: { length: 1, width: 1 },
  "circle-open": { length: 1, width: 1 },
  square: { length: 0.9, width: 0.9 },
  "square-open": { length: 0.9, width: 0.9 },
  cross: { length: 1.2, width: 1.2 },
  one: { length: 1.5, width: 1.6 },
  "only-one": { length: 1.5, width: 1.6 },
  "zero-or-one": { length: 2.4, width: 1.6 },
  many: { length: 1.5, width: 1.6 },
  "one-or-many": { length: 2, width: 1.6 },
  "zero-or-many": { length: 2.5, width: 1.6 },
};

const fill = (points: readonly Flat[]): Triangle[] =>
  points.slice(2).map((point, i) => [points[0]!, points[i + 1]!, point]);

/** A straight stroke `wide` units across, from `a` to `b`. */
const strip = (a: Flat, b: Flat, wide: number): Triangle[] => {
  const [du, dv] = [b[0] - a[0], b[1] - a[1]];
  const length = Math.hypot(du, dv);
  if (length <= 0) return [];
  const [nu, nv] = [(-dv / length) * (wide / 2), (du / length) * (wide / 2)];
  return fill([
    [a[0] + nu, a[1] + nv],
    [b[0] + nu, b[1] + nv],
    [b[0] - nu, b[1] - nv],
    [a[0] - nu, a[1] - nv],
  ]);
};

/** The outline of a convex shape, drawn `wide` units inwards so that it gets no bigger. */
const ring = (points: readonly Flat[], wide: number): Triangle[] => {
  const centre = [0, 1].map((k) => points.reduce((sum, p) => sum + p[k]!, 0) / points.length) as [number, number];
  /** Each edge moved `wide` towards the middle, as a point and a direction. */
  const edges = points.map((a, i) => {
    const b = points[(i + 1) % points.length]!;
    const [du, dv] = [b[0] - a[0], b[1] - a[1]];
    const length = Math.hypot(du, dv) || 1;
    let [nu, nv] = [-dv / length, du / length];
    const height = (centre[0] - a[0]) * nu + (centre[1] - a[1]) * nv;
    if (height < 0) [nu, nv] = [-nu, -nv];
    // Never past the middle, however thick the stroke.
    const by = Math.min(wide, Math.abs(height) * 0.6);
    return { at: [a[0] + nu * by, a[1] + nv * by] as Flat, d: [du, dv] as Flat };
  });
  const inner = edges.map((edge, i): Flat => {
    const before = edges[(i + edges.length - 1) % edges.length]!;
    const cross = before.d[0] * edge.d[1] - before.d[1] * edge.d[0];
    if (!cross) return edge.at;
    const t = ((edge.at[0] - before.at[0]) * edge.d[1] - (edge.at[1] - before.at[1]) * edge.d[0]) / cross;
    return [before.at[0] + before.d[0] * t, before.at[1] + before.d[1] * t];
  });
  return points.flatMap((a, i) => {
    const j = (i + 1) % points.length;
    return fill([a, points[j]!, inner[j]!, inner[i]!]);
  });
};

const circle = (centre: number, radius: number): Flat[] =>
  Array.from({ length: 20 }, (_, i) => {
    const a = Math.PI + (i / 20) * Math.PI * 2;
    return [centre + Math.cos(a) * radius, Math.sin(a) * radius];
  });

/**
 * The triangles of `shape`, for a plain arrow `length` long and `width` across. `stroke` draws its
 * outlines and bars. `stem` is the line's own width: a shape the line runs through draws that stretch.
 */
export const headFlat = (shape: HeadShape, length: number, width: number, stroke: number, stem: number): Triangle[] => {
  const factor = HEAD_FACTORS[shape];
  const [l, half] = [length * factor.length, (width * factor.width) / 2];
  const triangle: Flat[] = [
    [0, 0],
    [l, half],
    [l, -half],
  ];
  const diamond: Flat[] = [
    [0, 0],
    [l / 2, half],
    [l, 0],
    [l / 2, -half],
  ];
  const square: Flat[] = [
    [0, half],
    [l, half],
    [l, -half],
    [0, -half],
  ];
  const line = (from: number, to: number) => strip([from, 0], [to, 0], stem);
  const bar = (at: number) => strip([at, -half], [at, half], stroke);
  /** A crow's foot, spreading from `apex` to the end. */
  const foot = (apex: number) => [half, -half].flatMap((v) => strip([apex, 0], [0, v], stroke));
  /** A hollow circle that the line stops at and starts again behind. */
  const zero = (centre: number, radius: number) => [
    ...ring(circle(centre, radius), stroke),
    ...line(0, centre - radius),
    ...line(centre + radius, l),
  ];
  const made = (): Triangle[] => {
    switch (shape) {
      case "none":
        return [];
      case "arrow":
        return fill(triangle);
      case "open":
        return [...line(0, l), ...[half, -half].flatMap((v) => strip([0, 0], [l, v], stroke * 1.4))];
      case "triangle":
        return ring(triangle, stroke);
      case "diamond":
        return fill(diamond);
      case "diamond-open":
        return ring(diamond, stroke);
      case "circle":
        return fill(circle(l / 2, l / 2));
      case "circle-open":
        return ring(circle(l / 2, l / 2), stroke);
      case "square":
        return fill(square);
      case "square-open":
        return ring(square, stroke);
      case "cross":
        return [
          ...line(0, l),
          ...[1, -1].flatMap((way) => strip([l / 2 - half, -half * way], [l / 2 + half, half * way], stroke)),
        ];
      case "one":
        return [...line(0, l), ...bar(l * 0.5)];
      case "only-one":
        return [...line(0, l), ...bar(l * 0.35), ...bar(l * 0.7)];
      case "zero-or-one":
        return [...bar(l * 0.2), ...zero(l * 0.7, Math.min(half, l * 0.2))];
      case "many":
        return [...line(0, l), ...foot(l * 0.65)];
      case "one-or-many":
        return [...line(0, l), ...foot(l * 0.55), ...bar(l * 0.78)];
      case "zero-or-many":
        return [...foot(l * 0.42), ...zero(l * 0.75, Math.min(half, l * 0.18))];
    }
  };
  // A stroke's square end can reach a little past the tip or the back: it is cut off there.
  return made().map((t) => t.map(([u, v]): Flat => [Math.min(l, Math.max(0, u)), v]) as unknown as Triangle);
};
