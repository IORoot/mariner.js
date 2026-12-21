/**
 * Geometry of lines: paths of right angles on the ground plane, as lists of
 * corners from one end to the other.
 */
import { NODE_SIDES, type NodeSide } from "./renderer.ts";
import type { Rect } from "./turn.ts";

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** A point rounded to whole units, the spot a line's end is written at. */
export const roundPoint = ({ x, y }: Point): Point => ({ x: Math.round(x), y: Math.round(y) });

export type Axis = "x" | "y";

const same = (a: Point, b: Point) => a.x === b.x && a.y === b.y;

/** The same path without repeated points or corners it carries straight on through. */
export const simplify = (points: readonly Point[]): Point[] => {
  const distinct = points.filter((p, i) => i === 0 || !same(p, points[i - 1]!)).map(({ x, y }) => ({ x, y }));
  return distinct.filter((p, i) => {
    const [a, b] = [distinct[i - 1], distinct[i + 1]];
    return !a || !b || !((a.x === p.x && p.x === b.x) || (a.y === p.y && p.y === b.y));
  });
};

/** Which way a line leaves or meets a node's side. */
export const axisOf = (side: NodeSide): Axis => (side === "left" || side === "right" ? "x" : "y");

/**
 * Right angles through `points`. The first leg runs along `first` and the last
 * along `last`, where the points leave a choice.
 */
export const squared = (points: readonly Point[], first?: Axis, last?: Axis): Point[] =>
  simplify(
    points.flatMap((to, i) => {
      const from = points[i - 1];
      if (!from || from.x === to.x || from.y === to.y) return [to];
      const leaving = i === 1 ? first : undefined;
      const arriving = i === points.length - 1 ? last : undefined;
      // Out and in along one axis takes two corners, halfway.
      if (leaving && leaving === arriving) {
        const half = Math.round((from[leaving] + to[leaving]) / 2);
        const corner = (end: Point) => (leaving === "x" ? { x: half, y: end.y } : { x: end.x, y: half });
        return [corner(from), corner(to), to];
      }
      const start = leaving ?? (arriving ? (arriving === "x" ? "y" : "x") : "x");
      return [start === "x" ? { x: to.x, y: from.y } : { x: from.x, y: to.y }, to];
    }),
  );

export const sidePoint = ({ x, y, width, depth }: Rect, side: NodeSide): Point => ({
  x: side === "left" ? x : side === "right" ? x + width : x + Math.floor(width / 2),
  y: side === "top" ? y : side === "bottom" ? y + depth : y + Math.floor(depth / 2),
});

/** The side of `rect` that `point` is on, or else nearest to. */
export const sideOf = (rect: Rect, { x, y }: Point): NodeSide => {
  const distance: Record<NodeSide, number> = {
    left: Math.abs(x - rect.x) / Math.max(1, rect.width),
    right: Math.abs(x - rect.x - rect.width) / Math.max(1, rect.width),
    top: Math.abs(y - rect.y) / Math.max(1, rect.depth),
    bottom: Math.abs(y - rect.y - rect.depth) / Math.max(1, rect.depth),
  };
  return NODE_SIDES.reduce((best, side) => (distance[side] < distance[best] ? side : best));
};

/** Units of an end stretch left in place when it is moved, so the line still leaves its node squarely. */
const STUB = 2;

/** The axis a stretch is moved along: across the one it runs on. */
export const across = (a: Point, b: Point): Axis => (a.y === b.y ? "y" : "x");

type Range = readonly [number, number];

/** How far an end can slide: along its node's side, anywhere if it is loose, nowhere if not given. */
export interface Reach {
  readonly x: Range;
  readonly y: Range;
}

export interface Ends {
  readonly from?: Reach | undefined;
  readonly to?: Reach | undefined;
}

/** `end` as near to `value` along `axis` as it can get. */
const slid = (end: Point, reach: Reach | undefined, axis: Axis, value: number): Point =>
  reach ? { ...end, [axis]: Math.max(reach[axis][0], Math.min(reach[axis][1], value)) } : end;

/**
 * Moves the stretch from corner `i` to the next one `by` units sideways. An end
 * slides as far as it can, and is joined by a short leg if that isn't enough.
 */
export const moveStretch = (points: readonly Point[], i: number, by: number, ends: Ends = {}): Point[] => {
  const [a, b] = [points[i]!, points[i + 1]!];
  const axis = across(a, b);
  const along = axis === "x" ? "y" : "x";
  const length = b[along] - a[along];
  const stub = Math.sign(length) * Math.min(STUB, Math.floor(Math.abs(length) / 2));
  const target = a[axis] + by;
  const moved = (p: Point): Point => ({ ...p, [axis]: target });
  /** The corners replacing an end of the line, from the end inwards. */
  const fromEnd = (end: Point, reach: Reach | undefined, inwards: number) => {
    const next = slid(end, reach, axis, target);
    if (next[axis] === target) return [next];
    const turn = { ...next, [along]: next[along] + inwards };
    return [next, turn, moved(turn)];
  };
  return simplify([
    ...points.slice(0, i),
    ...(i === 0 ? fromEnd(a, ends.from, stub) : [moved(a)]),
    ...(i + 2 === points.length ? fromEnd(b, ends.to, -stub).toReversed() : [moved(b)]),
    ...points.slice(i + 2),
  ]);
};

/** Moves corner `k` to `to`, its neighbours following so that every turn stays square. */
export const moveCorner = (points: readonly Point[], k: number, to: Point, ends: Ends = {}): Point[] => {
  const [a, corner, b] = [points[k - 1]!, points[k]!, points[k + 1]!];
  const other = (axis: Axis): Axis => (axis === "x" ? "y" : "x");
  const runs = (from: Point, next: Point): Axis => (from.y === next.y ? "x" : "y");
  const [coming, going] = [runs(a, corner), runs(corner, b)];

  let before: Point[];
  if (k > 1) before = [...points.slice(0, k - 1), { ...a, [other(coming)]: to[other(coming)] }];
  else {
    const end = slid(a, ends.from, other(coming), to[other(coming)]);
    before = end[other(coming)] === to[other(coming)] ? [end] : squared([end, to], coming).slice(0, -1);
  }
  let after: Point[];
  if (k + 2 < points.length) after = [{ ...b, [other(going)]: to[other(going)] }, ...points.slice(k + 2)];
  else {
    const end = slid(b, ends.to, other(going), to[other(going)]);
    after = end[other(going)] === to[other(going)] ? [end] : squared([to, end], undefined, going).slice(1);
  }
  return simplify([...before, to, ...after]);
};

/** Pulls new corners out of the middle of a stretch, `by` units sideways. */
export const bump = (points: readonly Point[], i: number, by: number): Point[] => {
  const [a, b] = [points[i]!, points[i + 1]!];
  const axis = across(a, b);
  const along = axis === "x" ? "y" : "x";
  const length = b[along] - a[along];
  const half = Math.min(2, Math.floor(Math.abs(length) / 2));
  if (!half || !by) return simplify(points);
  const middle = Math.round((a[along] + b[along]) / 2);
  const step = Math.sign(length) * half;
  const near = { ...a, [along]: middle - step };
  const far = { ...a, [along]: middle + step };
  return simplify([
    ...points.slice(0, i + 1),
    near,
    { ...near, [axis]: near[axis] + by },
    { ...far, [axis]: far[axis] + by },
    far,
    ...points.slice(i + 1),
  ]);
};

/**
 * Takes corner `k` out, along with a neighbour if that is what it takes to lose a
 * corner. If nothing does, only the ends are left, for the route to be found again.
 */
export const removeCorner = (points: readonly Point[], k: number): Point[] => {
  const ends = [points[0]!, points.at(-1)!];
  const inner = (i: number) => i > 0 && i < points.length - 1;
  const tries = [[k], [k, k + 1], [k - 1, k]]
    .filter((gone) => gone.every(inner))
    .flatMap((gone) => {
      const left = points.filter((_, i) => !gone.includes(i));
      return [squared(left), squared(left.toReversed()).toReversed()];
    })
    .filter((next) => next.length < points.length)
    .sort((a, b) => a.length - b.length);
  return tries[0] ?? ends;
};
