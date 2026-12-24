/**
 * What of a set of flat faces is seen, as shapes in the order to paint them. Three steps: a coarse look
 * says which faces are seen at all; faces that pass through each other are cut where they meet; and every
 * two that overlap are compared by the planes they lie in. So what is in front doesn't depend on any
 * resolution, and edges stay clean however far the picture is enlarged. Only in a huge diagram are the
 * smallest faces left as that look found them.
 */

/** CSS px from the picture's top left, and units away from the viewer. */
export type Corner = readonly [x: number, y: number, z: number];

/** Shared by the faces that come out in the same colour. */
export interface Paint {
  /** CSS hex. */
  colour: string;
  opacity: number;
  /** Set if light or a shader has a say in the colour, so that it has to be read from the drawing. */
  readonly lit?: boolean;
}

/** An image on a face instead of a colour, such as an icon or a screen. */
export interface Bitmap {
  readonly url: string;
  /** SVG's `matrix(...)` numbers, which take the unit square to where the image goes. */
  readonly matrix: readonly number[];
  /** Its px are to stay sharp squares. */
  readonly crisp?: boolean;
}

/** A flat convex shape. */
export interface Face {
  readonly corners: readonly Corner[];
  /** The plane it lies in: how much farther it is with each px across and down, and how far at 0, 0. */
  readonly plane: readonly [across: number, down: number, at: number];
  readonly near: number;
  readonly far: number;
  readonly paint: Paint;
  readonly bitmap?: Bitmap | undefined;
  /** What it is part of: only faces of the same part are joined. */
  readonly part: number;
  /** Of faces at the same depth, the highest is in front. */
  readonly order: number;
  /** Something behind it can be seen. */
  readonly clear: boolean;
  /** Clear, but what is drawn later doesn't show behind it: so a faded model hides its own insides. */
  readonly veil?: boolean | undefined;
  /** The whole face, if this was cut from it. */
  readonly whole?: Face;
}

interface FaceOptions {
  readonly part: number;
  readonly order: number;
  readonly bitmap?: Bitmap | undefined;
  readonly clear?: boolean;
  readonly veil?: boolean;
}

/** Twice the area, more than 0 if the corners go round clockwise on screen. */
const turn = (corners: readonly Corner[]) => {
  let sum = 0;
  for (let i = 1; i + 1 < corners.length; i++) {
    const [a, b, c] = [corners[0]!, corners[i]!, corners[i + 1]!];
    sum += (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  }
  return sum;
};

/** Less than this many square px is nothing to see. */
const SPECK = 1e-3;

/** Nothing if it is seen edge on. */
export const faceOf = (given: readonly Corner[], paint: Paint, options: FaceOptions): Face | undefined => {
  const area = turn(given);
  if (Math.abs(area) < SPECK) return;
  const corners = area < 0 ? [...given].reverse() : given;
  // The three corners that make the largest triangle there is from the first: a sliver says little of the plane.
  const a = corners[0]!;
  let [b, c, most] = [corners[1]!, corners[2]!, 0];
  for (let i = 1; i + 1 < corners.length; i++) {
    const size = turn([a, corners[i]!, corners[i + 1]!]);
    if (size > most) [b, c, most] = [corners[i]!, corners[i + 1]!, size];
  }
  const across = ((b[2] - a[2]) * (c[1] - a[1]) - (c[2] - a[2]) * (b[1] - a[1])) / most;
  const down = ((c[2] - a[2]) * (b[0] - a[0]) - (b[2] - a[2]) * (c[0] - a[0])) / most;
  let [near, far] = [Infinity, -Infinity];
  for (const [, , z] of corners) {
    near = Math.min(near, z);
    far = Math.max(far, z);
  }
  const { part, order, bitmap, veil, clear = paint.opacity < 1 } = options;
  const plane = [across, down, a[2] - across * a[0] - down * a[1]] as const;
  return { corners, plane, near, far, paint, bitmap, part, order, clear, veil };
};

/** How far a face is at a point on it. Held to the face's own depths: one seen nearly edge on is steep. */
export const depthAt = ({ plane, near, far }: Face, x: number, y: number) =>
  Math.min(far, Math.max(near, plane[0] * x + plane[1] * y + plane[2]));

/** The point `t` of the way from one to the other. */
export const between = (from: Corner, to: Corner, t: number): Corner => [
  from[0] + (to[0] - from[0]) * t,
  from[1] + (to[1] - from[1]) * t,
  from[2] + (to[2] - from[2]) * t,
];

/** The part of a convex shape where `value` is 0 or less. */
export const clip = (corners: readonly Corner[], value: (corner: Corner) => number): Corner[] => {
  const kept: Corner[] = [];
  if (!corners.length) return kept;
  let from = corners.at(-1)!;
  let was = value(from);
  for (const to of corners) {
    const is = value(to);
    if ((was < 0 && is > 0) || (was > 0 && is < 0)) kept.push(between(from, to, was / (was - is)));
    if (is <= 0) kept.push(to);
    [from, was] = [to, is];
  }
  return kept;
};

/** Ms to work for before letting the page draw a frame, which it has 16 for. */
const STRETCH = 12;

/**
 * Lets the page do something else, once this has gone on a while, and throws if `signal` has been aborted.
 * Unlike a timer, a hidden tab doesn't slow it.
 */
export const createRests = (signal?: AbortSignal) => {
  let since = performance.now();
  return async () => {
    if (performance.now() - since < STRETCH) return;
    await new Promise<void>((resolve) => {
      const { port1, port2 } = new MessageChannel();
      port1.onmessage = () => {
        port1.close();
        resolve();
      };
      port2.postMessage(0);
    });
    signal?.throwIfAborted();
    since = performance.now();
  };
};
export type Rest = ReturnType<typeof createRests>;

/** The view in samples, `density` of them to a px each way, and the face seen at each. */
interface Samples {
  readonly columns: number;
  readonly rows: number;
  readonly density: number;
  /** Index of the face seen at each sample, or -1. */
  readonly seen: Int32Array;
}

/** Calls `visit` with each row of samples inside a convex shape: the first, and one past the last. */
export const scan = (
  corners: readonly Corner[],
  { columns, rows, density }: Omit<Samples, "seen">,
  visit: (first: number, end: number, row: number) => void,
) => {
  let [top, bottom] = [Infinity, -Infinity];
  for (const [, y] of corners) {
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  const last = Math.min(rows, Math.ceil(bottom * density - 0.5));
  for (let row = Math.max(0, Math.ceil(top * density - 0.5)); row < last; row++) {
    const y = (row + 0.5) / density;
    let [left, right] = [Infinity, -Infinity];
    let from = corners[corners.length - 1]!;
    for (const to of corners) {
      if (from[1] <= y !== to[1] <= y) {
        const x = from[0] + ((to[0] - from[0]) * (y - from[1])) / (to[1] - from[1]);
        left = Math.min(left, x);
        right = Math.max(right, x);
      }
      from = to;
    }
    const first = Math.max(0, Math.ceil(left * density - 0.5));
    const end = Math.min(columns, Math.ceil(right * density - 0.5));
    if (first < end) visit(row * columns + first, row * columns + end, row);
  }
};

/** The most samples to take: each needs 8 bytes. */
const MOST_SAMPLES = 12e6;

/** `limit` is the most to a side. */
export const sampleGrid = (width: number, height: number, limit = Infinity) => {
  // 3 to a px finds all but the slightest faces, which are looked for by their corners. One less than the limit, as it
  // is rounded up.
  const density = Math.min(3, Math.sqrt(MOST_SAMPLES / (width * height)), (limit - 1) / Math.max(width, height));
  return { columns: Math.ceil(width * density), rows: Math.ceil(height * density), density };
};

/** Finds the nearest of these faces at each sample. */
export const look = async (faces: readonly Face[], grid: Omit<Samples, "seen">, rest: Rest): Promise<Samples> => {
  const size = grid.columns * grid.rows;
  const samples = { ...grid, seen: new Int32Array(size).fill(-1) };
  const depths = new Float32Array(size).fill(Infinity);
  for (let i = 0; i < faces.length; i++) {
    if (!(i & 63)) await rest();
    const { corners, plane, near, far, order } = faces[i]!;
    const step = plane[0] / grid.density;
    scan(corners, samples, (first, end, row) => {
      let depth = (plane[0] * (first - row * grid.columns + 0.5) + plane[1] * (row + 0.5)) / grid.density + plane[2];
      for (let at = first; at < end; at++, depth += step) {
        const held = depth < near ? near : depth > far ? far : depth;
        const gap = held - depths[at]!;
        if (gap > LEVEL || (gap > -LEVEL && order < faces[samples.seen[at]!]!.order)) continue;
        depths[at] = held;
        samples.seen[at] = i;
      }
    });
  }
  return samples;
};

/**
 * Gives every lit paint among these faces the colour it was drawn in, on average. `pixels` is a drawing of
 * just them, RGBA from the bottom row up, with a px to each sample.
 */
export const readColours = async (faces: readonly Face[], samples: Samples, pixels: Uint8Array, rest: Rest) => {
  const { columns, rows, seen } = samples;
  const paints = [...new Set(faces.map(({ paint }) => paint).filter(({ lit }) => lit))];
  const numbers = new Map(paints.map((paint, i) => [paint, i]));
  const paintOf = Int32Array.from(faces, ({ paint }) => numbers.get(paint) ?? -1);
  // For each paint, the sums of its samples with their own kind on both sides, then of all: red, green, blue and how many.
  const sums = new Float64Array(paints.length * 8);
  for (let row = 0; row < rows; row++) {
    if (!(row & 63)) await rest();
    for (let at = row * columns; at < (row + 1) * columns; at++) {
      const face = seen[at]!;
      const paint = face < 0 ? -1 : paintOf[face]!;
      if (paint < 0) continue;
      const from = 4 * ((rows - 1 - 2 * row) * columns + at);
      const inside = paintOf[seen[at - 1]!] === paint && paintOf[seen[at + 1]!] === paint;
      for (const into of inside ? [paint * 8, paint * 8 + 4] : [paint * 8 + 4]) {
        for (let k = 0; k < 3; k++) sums[into + k]! += pixels[from + k]!;
        sums[into + 3]!++;
      }
    }
  }
  paints.forEach((paint, i) => {
    const sum = [i * 8, i * 8 + 4].map((from) => sums.subarray(from, from + 4)).find((part) => part[3]);
    // Of what no sample landed on, the colour it was given will do.
    if (!sum) return;
    const [r, g, b] = [...sum].map((all) => Math.round(all / sum[3]!));
    paint.colour = hex((r! << 16) | (g! << 8) | b!);
  });
};

/** CSS hex of a colour that is one number, two hex digits each for red, green and blue. */
export const hex = (colour: number) => `#${colour.toString(16).padStart(6, "0")}`;

/** Depths this close, in units, are the same: which is in front goes by `order`. */
const LEVEL = 2e-4;
/** Overlaps of fewer square px than this don't show, even enlarged. */
const SHOWS = 0.01;

/** Whether some edge of `a` has all of `b` outside it, give or take a hair: neighbours share an edge. */
const apart = (a: readonly Corner[], b: readonly Corner[]) => {
  let from = a[a.length - 1]!;
  for (const to of a) {
    const [ex, ey] = [to[0] - from[0], to[1] - from[1]];
    // About a hundredth of a px, which is as fine as the file's numbers are.
    const hair = 0.01 * (Math.abs(ex) + Math.abs(ey));
    let outside = true;
    for (const p of b)
      if (ex * (p[1] - from[1]) - ey * (p[0] - from[0]) > hair) {
        outside = false;
        break;
      }
    if (outside) return true;
    from = to;
  }
  return false;
};

/** Where two shapes overlap; nothing if that is too little to show. */
const overlapOf = (a: Face, b: Face) => {
  if (apart(a.corners, b.corners) || apart(b.corners, a.corners)) return;
  let shared: readonly Corner[] = a.corners;
  let from = b.corners[b.corners.length - 1]!;
  for (const to of b.corners) {
    const [ex, ey, [x, y]] = [to[0] - from[0], to[1] - from[1], from];
    shared = clip(shared, (p) => ey * (p[0] - x) - ex * (p[1] - y));
    if (shared.length < 3) return;
    from = to;
  }
  return turn(shared) / 2 < SHOWS ? undefined : shared;
};

/** The part of a face that is in front of another. */
export const partBefore = (face: Face, other: Face): Corner[] => {
  const shared = overlapOf(face, other) ?? [];
  const part = clip(shared, ([x, y]) => depthAt(face, x, y) - depthAt(other, x, y));
  return turn(part) / 2 > SHOWS ? part : [];
};

/** What is left of a shape without the part in another. */
const outside = (corners: readonly Corner[], other: readonly Corner[]) => {
  const pieces: (readonly Corner[])[] = [];
  let left = corners;
  let from = other[other.length - 1]!;
  for (const to of other) {
    const [ex, ey, [x, y]] = [to[0] - from[0], to[1] - from[1], from];
    const side = (p: Corner) => ey * (p[0] - x) - ex * (p[1] - y);
    pieces.push(clip(left, (p) => -side(p)));
    left = clip(left, side);
    from = to;
  }
  return pieces.filter((piece) => turn(piece) / 2 > SHOWS);
};

interface Rule {
  readonly under: Face;
  readonly over: Face;
  /** Square px that say so. */
  readonly area: number;
}

/** A face, with the box it fits in. */
interface Boxed {
  readonly face: Face;
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

const boxed = (face: Face): Boxed => {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of face.corners) {
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  return { face, left, top, right, bottom };
};

/** Side of the squares that faces are looked up by, in px. */
const CELL = 16;

/**
 * Cuts faces that pass through each other or go behind a veil, and says which of every two that overlap is in front.
 * Some of the rules are about faces that were cut afterwards, and so aren't among those it returns.
 */
const compare = async (faces: readonly Face[], width: number, height: number, rest: Rest) => {
  const columns = Math.ceil(width / CELL);
  const rows = Math.ceil(height / CELL);
  const cells: Boxed[][] = Array.from({ length: columns * rows }, () => []);
  const cellsOf = ({ left, top, right, bottom }: Boxed) => {
    const cell = (at: number, count: number) => Math.min(count - 1, Math.max(0, Math.floor(at / CELL)));
    const found: Boxed[][] = [];
    for (let row = cell(top, rows); row <= cell(bottom, rows); row++)
      for (let column = cell(left, columns); column <= cell(right, columns); column++)
        found.push(cells[row * columns + column]!);
    return found;
  };

  const waiting = [...faces].reverse();
  const kept = new Set<Face>();
  const gone = new Set<Face>();
  const rules: Rule[] = [];
  /** Has the pieces a face was cut into compared in its place. */
  const replace = (cut: Face, pieces: readonly (readonly Corner[])[]) => {
    for (const corners of pieces) waiting.push({ ...cut, corners, whole: cut.whole ?? cut });
    gone.add(cut);
    kept.delete(cut);
  };
  let count = 0;
  next: while (waiting.length) {
    if (!(count++ & 63)) await rest();
    const face = waiting.pop()!;
    const box = boxed(face);
    const own = cellsOf(box);
    const met = new Set<Face>();
    const found: Rule[] = [];
    for (const cell of own)
      for (const { face: other, left, top, right, bottom } of cell) {
        if (left >= box.right || right <= box.left || top >= box.bottom || bottom <= box.top) continue;
        if (own.length > 1 && met.has(other)) continue;
        met.add(other);
        if (gone.has(other) || (face.whole ?? face) === (other.whole ?? other)) continue;
        const shared = overlapOf(face, other);
        if (!shared) continue;
        const gap = ([x, y]: Corner) => depthAt(face, x, y) - depthAt(other, x, y);
        const gaps = shared.map(gap);
        const [least, most] = [Math.min(...gaps), Math.max(...gaps)];
        const area = turn(shared) / 2;
        let front = most <= LEVEL && least >= -LEVEL ? face.order > other.order : most + least < 0;
        if (least < -LEVEL && most > LEVEL) {
          const ahead = turn(clip(shared, gap)) / 2;
          front = ahead > area / 2;
          if (ahead > SHOWS && area - ahead > SHOWS) {
            // The smaller is cut, so that a Platform isn't by all that stands in it. A bitmap can't be.
            const small = other.bitmap || (!face.bitmap && turn(face.corners) <= turn(other.corners)) ? face : other;
            const [p, q] = [face.plane, other.plane];
            const side = ([x, y]: Corner) => (p[0] - q[0]) * x + (p[1] - q[1]) * y + p[2] - q[2];
            const pieces = [clip(small.corners, side), clip(small.corners, (corner) => -side(corner))];
            if (!small.bitmap && pieces.every((corners) => turn(corners) > SPECK)) {
              replace(small, pieces);
              if (small === face) continue next;
              continue;
            }
          }
        }
        const [under, over] = front ? [other, face] : [face, other];
        if (over.veil && under.clear && under.order > over.order && !under.bitmap) {
          replace(under, outside(under.corners, over.corners));
          if (under === face) continue next;
          continue;
        }
        found.push({ under, over, area });
      }
    for (const rule of found) rules.push(rule);
    for (const cell of own) cell.push(box);
    kept.add(face);
  }
  return { faces: [...kept], rules };
};

/** What is nearest at each sample, among the solid faces and among the veils. */
export interface Sights {
  readonly solid: Sight;
  readonly veils: Sight;
}

interface Sight {
  readonly faces: readonly Face[];
  /** They count by those. */
  readonly samples: Samples;
}

/** The faces of which any part can be seen. */
const inSight = async (faces: readonly Face[], { solid, veils }: Sights, rest: Rest) => {
  const { samples } = solid;
  const { columns, density } = samples;
  const found: Face[] = [];
  for (let i = 0; i < faces.length; i++) {
    if (!(i & 63)) await rest();
    const face = faces[i]!;
    const whole = face.whole ?? face;
    const isBefore = (other: Face | undefined, x: number, y: number) =>
      !other || other === whole || depthAt(face, x, y) <= depthAt(other, x, y) + LEVEL;
    const isUnveiled = (at: number, x: number, y: number) => {
      const veil = face.clear ? veils.faces[veils.samples.seen[at]!] : undefined;
      return !veil || face.order <= veil.order || isBefore(veil, x, y);
    };
    const isAhead = (at: number, x: number, y: number) => {
      const top = solid.faces[samples.seen[at]!];
      return (!top || top === whole || (face.clear && isBefore(top, x, y))) && isUnveiled(at, x, y);
    };
    let shows = false;
    scan(face.corners, samples, (first, end, row) => {
      for (let at = first; at < end && !shows; at++)
        shows = isAhead(at, (at - row * columns + 0.5) / density, (row + 0.5) / density);
    });
    // No sample may have landed on one so small, so look near its corners too.
    if (!shows) {
      const middle = [0, 1].map((k) => face.corners.reduce((sum, corner) => sum + corner[k]!, 0) / face.corners.length);
      shows = face.corners.some((corner) => {
        // Most of the way out, but clear of the edge, where the sample may be of a neighbour.
        const [x, y] = [0, 1].map((k) => middle[k]! + 0.7 * (corner[k]! - middle[k]!)) as [number, number];
        const at = Math.floor(y * density) * columns + Math.floor(x * density);
        return isBefore(solid.faces[samples.seen[at]!], x, y) && isUnveiled(at, x, y);
      });
    }
    if (shows) found.push(face);
  }
  return found;
};

/** Faces of one part that lie in one plane, in one colour: painted together, they have no seams. */
export interface Shape {
  readonly faces: Face[];
  readonly paint: Paint;
  readonly bitmap?: Bitmap | undefined;
  readonly clear: boolean;
}

const fillOf = ({ paint, clear }: Pick<Face, "paint" | "clear">) => (clear ? "" : paint.colour);

const shapesOf = (faces: readonly Face[]) => {
  const flat = new Map<string, Shape[]>();
  const shapes: Shape[] = [];
  for (const face of faces) {
    const { part, paint, plane, bitmap, clear, corners } = face;
    const key = `${part} ${paint.colour} ${paint.opacity} ${clear} ${bitmap?.url}`;
    if (!flat.has(key)) flat.set(key, []);
    const others = flat.get(key)!;
    const slack = LEVEL * (1 + Math.abs(plane[0]) + Math.abs(plane[1]));
    // Faces of one plane come one after another, or nearly: looking only at the last few keeps a model of thousands quick.
    const same = others
      .slice(-32)
      .find(({ faces: [first] }) =>
        corners.every(([x, y, z]) => Math.abs(first!.plane[0] * x + first!.plane[1] * y + first!.plane[2] - z) < slack),
      );
    if (same) same.faces.push(face);
    else {
      const shape = { faces: [face], paint, bitmap, clear };
      others.push(shape);
      shapes.push(shape);
    }
  }
  return shapes;
};

/** Shapes by number, with the numbers of what each is to be painted after and before. */
const linksOf = async (shapes: readonly Shape[], rules: readonly Rule[], rest: Rest) => {
  const numbers = new Map<Face, number>();
  shapes.forEach(({ faces }, i) => {
    for (const face of faces) numbers.set(face, i);
  });
  /** What each waits for, and the square px that say so. */
  const after = shapes.map(() => new Map<number, number>());
  const before = shapes.map(() => new Set<number>());
  for (let i = 0; i < rules.length; i++) {
    if (!(i & 1023)) await rest();
    const { under, over, area } = rules[i]!;
    const [first, then] = [numbers.get(under)!, numbers.get(over)!];
    if (first === then) continue;
    after[then]!.set(first, (after[then]!.get(first) ?? 0) + area);
    before[first]!.add(then);
  }
  return { after, before };
};

/** Splits up any shape that would have to be painted both before and after another. */
const untangle = async (shapes: readonly Shape[], rules: readonly Rule[], rest: Rest) => {
  const { after, before } = await linksOf(shapes, rules, rest);
  // Take away whatever waits for nothing, or that nothing waits for, until only what goes round in rings is left.
  const left = new Set(shapes.keys());
  for (const [from, to] of [
    [after, before],
    [before, after],
  ] as const) {
    const waits = from.map((others) => [...others.keys()].filter((other) => left.has(other)).length);
    const free = [...left].filter((i) => !waits[i]);
    for (let i = free.pop(); i !== undefined; i = free.pop()) {
      left.delete(i);
      for (const next of to[i]!.keys()) if (left.has(next) && !--waits[next]!) free.push(next);
    }
  }
  return shapes.flatMap((shape, i) =>
    // A bitmap is painted whole, whatever faces it is on.
    left.has(i) && !shape.bitmap ? shape.faces.map((face) => ({ ...shape, faces: [face] })) : [shape],
  );
};

/** The order to paint shapes in: each after all it is in front of. */
const paintingOrder = async (shapes: readonly Shape[], rules: readonly Rule[], rest: Rest) => {
  const { after, before } = await linksOf(shapes, rules, rest);
  const order: Shape[] = [];
  const left = new Set(shapes.keys());
  /** By colour: a run of one colour takes less room in the file. */
  const ready = new Map<string, number[]>();
  const release = (i: number) => {
    const fill = fillOf(shapes[i]!);
    if (!ready.has(fill)) ready.set(fill, []);
    ready.get(fill)!.push(i);
  };
  for (const i of left) if (!after[i]!.size) release(i);
  let fill = "";
  while (left.size) {
    if (!(left.size & 63)) await rest();
    if (!ready.has(fill)) {
      const [next] = ready.keys();
      if (next === undefined) {
        // They overlap in a ring, so no order is right. Go back along what each waits for until one comes
        // round again, and drop the rule with the fewest px behind it.
        const trail: number[] = [];
        let [at] = left;
        while (!trail.includes(at!)) {
          trail.push(at!);
          [at] = after[at!]!.keys();
        }
        const ring = trail.slice(trail.indexOf(at!));
        const areaOf = (i: number) => after[ring[i]!]!.get(ring[(i + 1) % ring.length]!)!;
        const weakest = [...ring.keys()].reduce((a, b) => (areaOf(b) < areaOf(a) ? b : a));
        const freed = ring[weakest]!;
        after[freed]!.delete(ring[(weakest + 1) % ring.length]!);
        if (!after[freed]!.size) release(freed);
        continue;
      }
      fill = next;
    }
    const waiting = ready.get(fill)!;
    const i = waiting.pop()!;
    if (!waiting.length) ready.delete(fill);
    left.delete(i);
    order.push(shapes[i]!);
    for (const next of before[i]!) if (after[next]!.delete(i) && !after[next]!.size) release(next);
  }
  return order;
};

/**
 * shortcut: only this many of the largest faces are shapes, as more take too long to compare and too much room; the rest
 * are sampled, and look square enlarged. Raise it if a diagram of 300 Nodes has to stay sharp at 5 times.
 */
const MOST_FACES = 120_000;

/** What to paint: shapes, first to last, and then the samples of those in `dust`, which are too small and too many. */
interface Arrangement {
  readonly shapes: Shape[];
  readonly dust: ReadonlySet<Face>;
}

export const arrange = async (
  faces: readonly Face[],
  sights: Sights,
  [width, height]: readonly [number, number],
  rest: Rest,
): Promise<Arrangement> => {
  const seen = await inSight(faces, sights, rest);
  const sizes = Float64Array.from(seen, ({ corners }) => turn(corners));
  const least = sizes.toSorted().at(-MOST_FACES) ?? 0;
  await rest();
  const dust = new Set(seen.filter(({ clear }, i) => sizes[i]! < least && !clear));
  await rest();
  // The largest go first, so that there is little to compare them with yet.
  const largest = seen
    .map((face, i) => ({ face, size: sizes[i]! }))
    .filter(({ size }) => size >= least)
    .sort((a, b) => b.size - a.size)
    .map(({ face }) => face);
  const { faces: cut, rules } = await compare(largest, width, height, rest);
  const pieces = new Set((await inSight(cut, sights, rest)).sort((a, b) => a.order - b.order));
  const told = rules.filter(({ under, over }) => pieces.has(under) && pieces.has(over));
  const shapes = await untangle(shapesOf([...pieces]), told, rest);
  return { shapes: await paintingOrder(shapes, told, rest), dust };
};
