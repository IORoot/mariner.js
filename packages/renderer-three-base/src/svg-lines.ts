/**
 * What an SVG strokes: the seams between shapes, for no hairline to show there, and how much of each line drawn on
 * or round the faces can be seen.
 */
import { between, type Corner, depthAt, type Face, type Shape, type Sights } from "./svg-faces.ts";

/** Round to round, a hundredth of a px apart, corners are the same. */
export const keyOf = ([x, y]: Corner) => Math.round(x * 100) * 1e7 + Math.round(y * 100);

type Edge = readonly [Corner, Corner];

const edgesOf = ({ corners }: Face): Edge[] => corners.map((corner, i) => [corner, corners[(i + 1) % corners.length]!]);

const edgeKey = ([from, to]: Edge) => {
  const [a, b] = [keyOf(from), keyOf(to)];
  return a < b ? `${a} ${b}` : `${b} ${a}`;
};

/** Whether an edge is part of another. */
const liesOn = (edge: Edge, [p, q]: Edge) => {
  const [ex, ey] = [q[0] - p[0], q[1] - p[1]];
  // Within 0.002 px of it: cutting moves a corner by a rounding error, and no two real edges are so close.
  const hair = 0.002 * Math.hypot(ex, ey);
  return edge.every(([x, y]) => Math.abs(ex * (y - p[1]) - ey * (x - p[0])) <= hair);
};

/** How much of an edge, painted as wide as a seam, to leave out for its corners not to cross the edge it ends at. */
const shortBy = ([a, b]: Edge, [c, d]: Edge) => {
  const [x, y, u, v] = [b[0] - a[0], b[1] - a[1], d[0] - c[0], d[1] - c[1]];
  return ((SEAM / 2) * Math.abs((x * u + y * v) / (x * v - y * u))) / Math.hypot(x, y);
};

/** How wide the edge that goes on under the next shape is, half of it on either side. */
export const SEAM = 0.4;

/**
 * For each layer, painted in turn, the edges it shares with a later one. Those are where the paint has to go
 * on a little under the next, or what is behind would show through as a hairline. Everywhere else a shape
 * ends exactly where it should.
 */
export const seamsOf = (layers: readonly (readonly Shape[])[]): Edge[][] => {
  /** By edge, before any cutting: the faces on it. */
  const sharing = new Map<string, Face[]>();
  /** The last layer that has any of a face. */
  const last = new Map<Face, number>();
  layers.forEach((shapes, i) => {
    for (const { faces } of shapes)
      for (const face of faces) {
        const whole = face.whole ?? face;
        if (!last.has(whole))
          for (const edge of edgesOf(whole)) {
            const key = edgeKey(edge);
            if (sharing.has(key)) sharing.get(key)!.push(whole);
            else sharing.set(key, [whole]);
          }
        last.set(whole, i);
      }
  });
  return layers.map((shapes, i) =>
    shapes.flatMap(({ faces, clear, bitmap }) =>
      clear || bitmap
        ? []
        : faces.flatMap((face) => {
            const uncut = face.whole && edgesOf(face.whole);
            const edges = edgesOf(face);
            /** The faces on the other side of each. Of an edge that was cut, or is an outline, there are none. */
            const beside = edges.map((edge) => {
              const on = uncut ? uncut.find((whole) => liesOn(edge, whole)) : edge;
              return (on && sharing.get(edgeKey(on))!.filter((other) => other !== (face.whole ?? face))) ?? [];
            });
            return edges.flatMap((edge, k) => {
              if (!beside[k]!.some((other) => last.get(other)! > i)) return [];
              // It stops short of an outline or a cut, so as not to stick out past it.
              const [before, after] = [(k || edges.length) - 1, (k + 1) % edges.length];
              const start = beside[before]!.length ? 0 : shortBy(edge, edges[before]!);
              const end = beside[after]!.length ? 1 : 1 - shortBy(edge, edges[after]!);
              return start < end ? [[between(...edge, start), between(...edge, end)] as const] : [];
            });
          }),
    ),
  );
};

/** A line drawn on or round what is there. */
export interface Ink {
  readonly from: Corner;
  readonly to: Corner;
  readonly colour: string;
  readonly width: number;
  readonly opacity: number;
}

/**
 * How far into a face a line can be, in units, and still be drawn on it. An outline lies on the
 * very edge of the faces beside it, so a little either way says nothing.
 */
const SUNK = 0.06;

/** The stretches of a line that aren't hidden, with how much of it shows through what is in front. */
export const stretches = (
  { from, to, opacity }: Ink,
  { solid, veils }: Sights,
): (readonly [from: Corner, to: Corner, shows: number])[] => {
  const { columns, rows, density } = solid.samples;
  const steps = Math.max(1, Math.ceil(4 * Math.hypot(to[0] - from[0], to[1] - from[1])));
  const at = (i: number) => between(from, to, i / steps);
  const isBehind = (face: Face | undefined, [x, y, z]: Corner) => face && z > depthAt(face, x, y) + SUNK;
  const showsAt = (corner: Corner) => {
    const [column, row] = [Math.floor(corner[0] * density), Math.floor(corner[1] * density)];
    let most = 0;
    // An edge is seen if either of the faces beside it is there.
    for (let r = Math.max(0, row - 1); r <= Math.min(rows - 1, row + 1); r++)
      for (let c = Math.max(0, column - 1); c <= Math.min(columns - 1, column + 1); c++) {
        const sample = r * columns + c;
        if (isBehind(solid.faces[solid.samples.seen[sample]!], corner)) continue;
        const veil = veils.faces[veils.samples.seen[sample]!];
        if (!isBehind(veil, corner)) return 1;
        // A faded line is on a faded model, which hides its own insides.
        if (opacity === 1) most = Math.max(most, 1 - veil!.paint.opacity);
      }
    return most;
  };
  const found: (readonly [Corner, Corner, number])[] = [];
  let start = 0;
  let shows = showsAt(from);
  for (let i = 1; i <= steps + 1; i++) {
    const next = i <= steps ? showsAt(at(i)) : -1;
    if (next === shows) continue;
    // Of a longer line, less than half a px at an end shows round a corner, and less than 2 px midway past a rim.
    const least = start === 0 || i > steps ? 2 : 8;
    if (shows && i - 1 - start >= Math.min(least, steps)) found.push([at(start), at(i - 1), shows]);
    [start, shows] = [i, next];
  }
  return found;
};
