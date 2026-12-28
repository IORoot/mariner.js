/**
 * Models made from a flat symbol: an upright cut-out, a few layers thick, on a
 * stand. It is written once, as outlines in a square 10 across with `[0, 0]` at
 * the bottom left, and both drawings of it are made from them.
 *
 * Each part of a symbol is a little thicker than the one before, so that it
 * shows on the front and the back. The front of the stand is kept clear, for an
 * Icon and for the light that blinks there.
 */
import type { Key } from "@mariner/entities-basic";
import { type Product, product, rounded } from "./product.ts";
import { arc, frame } from "./shapes.ts";

export type Outline = readonly (readonly [number, number])[];
type Role = "body" | "accent" | "light";
/** What is drawn in one colour. A later part covers an earlier one. */
export type Part = readonly [role: Role, ...shapes: Outline[]];

// --- Outlines, for writing symbols with ---

/** From its corners: `x, y, x, y, ...`. */
export const poly = (...at: number[]): Outline =>
  Array.from({ length: at.length / 2 }, (_, i) => [at[i * 2]!, at[i * 2 + 1]!]);

export const rect = (x0: number, y0: number, x1: number, y1: number): Outline => poly(x0, y0, x1, y0, x1, y1, x0, y1);

/** A rectangle with round corners. */
export const tile = (x0 = 0.4, y0 = 0.4, x1 = 9.6, y1 = 9.6, radius = 1.4): Outline =>
  rounded([x0, y0], [x1, y1], radius, 4);

export const disc = (x: number, y: number, radius: number): Outline => arc(x, y, radius);

/** An ellipse, turned anticlockwise by `tilt` degrees. */
export const oval = (x: number, y: number, across: number, up: number, tilt = 0): Outline => {
  const [cos, sin] = [Math.cos((tilt * Math.PI) / 180), Math.sin((tilt * Math.PI) / 180)];
  return arc(0, 0, 1).map(([u, v]) => [x + u * across * cos - v * up * sin, y + u * across * sin + v * up * cos]);
};

/** One outline with another cut out of it. */
export const cut = (outer: Outline, hole: Outline): Outline => frame([...outer] as never, [...hole] as never);

/** `radius` is to the outside. */
export const ring = (x: number, y: number, radius: number, thick: number): Outline =>
  cut(disc(x, y, radius), disc(x, y, radius - thick));

/** A line `width` thick through these points, with sharp corners. */
export const line = (width: number, ...at: number[]): Outline => along(width, poly(...at));

const along = (width: number, points: Outline): Outline => {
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

/** Part of a circle, as a line; `from` and `to` are degrees, anticlockwise from the right. */
export const curve = (width: number, x: number, y: number, radius: number, from: number, to: number): Outline =>
  along(width, arc(x, y, radius, from, to));

/** A line winding outwards from one radius to another. */
export const spiral = (
  width: number,
  [x, y]: readonly [number, number],
  [r0, r1]: readonly [number, number],
  [from, to]: readonly [number, number],
): Outline => {
  const steps = Math.ceil(Math.abs(to - from) / 20);
  return along(
    width,
    Array.from({ length: steps + 1 }, (_, i) => {
      const [angle, r] = [((from + ((to - from) * i) / steps) * Math.PI) / 180, r0 + ((r1 - r0) * i) / steps];
      return [x + Math.cos(angle) * r, y + Math.sin(angle) * r];
    }),
  );
};

/** `sides` corners at `radius`, one of them `turn` degrees round from the top. */
export const regular = (x: number, y: number, radius: number, sides: number, turn = 0): Outline =>
  star(x, y, radius, radius * Math.cos(Math.PI / sides), sides, turn);

/** Points at `radius` with notches between them at `inner`. */
export const star = (x: number, y: number, radius: number, inner: number, points: number, turn = 0): Outline =>
  Array.from({ length: points * 2 }, (_, i) => {
    const angle = Math.PI / 2 + (turn * Math.PI) / 180 + (i * Math.PI) / points;
    const r = i % 2 ? inner : radius;
    return [x + Math.cos(angle) * r, y + Math.sin(angle) * r];
  });

/** A cog with square teeth. */
export const cog = (x: number, y: number, radius: number, teeth = 8, tooth = radius * 0.24): Outline =>
  Array.from({ length: teeth * 4 }, (_, i) => {
    const angle = ((Math.floor(i / 2) + (i % 2 ? 0.36 : -0.36) + 0.5) * Math.PI) / teeth;
    const r = Math.floor(i / 2) % 2 ? radius - tooth : radius;
    return [x + Math.cos(angle) * r, y + Math.sin(angle) * r];
  });

/** Each letter as lines on a grid 4 wide and 6 high. */
const LETTERS: Readonly<Record<string, readonly (readonly number[])[]>> = {
  A: [
    [0, 0, 2, 6, 4, 0],
    [0.9, 2, 3.1, 2],
  ],
  C: [[4, 5, 3, 6, 1, 6, 0, 5, 0, 1, 1, 0, 3, 0, 4, 1]],
  D: [[0, 0, 0, 6, 2.6, 6, 4, 4.5, 4, 1.5, 2.6, 0, 0, 0]],
  E: [
    [4, 6, 0, 6, 0, 0, 4, 0],
    [0, 3, 3.2, 3],
  ],
  F: [
    [4, 6, 0.6, 6, 0.6, 0],
    [0.6, 3, 3.4, 3],
  ],
  G: [[4, 5, 3, 6, 1, 6, 0, 5, 0, 1, 1, 0, 4, 0, 4, 3, 2.2, 3]],
  H: [
    [0, 0, 0, 6],
    [4, 0, 4, 6],
    [0, 3, 4, 3],
  ],
  J: [[3.6, 6, 3.6, 1, 2.6, 0, 1, 0, 0, 1.2]],
  K: [
    [0, 0, 0, 6],
    [4, 6, 0.2, 2.8],
    [1.4, 3.8, 4, 0],
  ],
  L: [[0, 6, 0, 0, 4, 0]],
  M: [[0, 0, 0, 6, 2, 3, 4, 6, 4, 0]],
  N: [[0, 0, 0, 6, 4, 0, 4, 6]],
  P: [[0, 0, 0, 6, 3, 6, 4, 5, 4, 3.8, 3, 2.8, 0, 2.8]],
  Q: [
    [3, 0, 1, 0, 0, 1, 0, 5, 1, 6, 3, 6, 4, 5, 4, 1, 3, 0],
    [2.4, 1.8, 4.4, -0.4],
  ],
  R: [
    [0, 0, 0, 6, 3, 6, 4, 5, 4, 3.8, 3, 2.8, 0, 2.8],
    [2, 2.8, 4, 0],
  ],
  S: [[4, 5.2, 3.2, 6, 0.8, 6, 0, 5.2, 0, 3.8, 0.8, 3, 3.2, 3, 4, 2.2, 4, 0.8, 3.2, 0, 0.8, 0, 0, 0.8]],
  T: [
    [0, 6, 4, 6],
    [2, 6, 2, 0],
  ],
  U: [[0, 6, 0, 1, 1, 0, 3, 0, 4, 1, 4, 6]],
  V: [[0, 6, 2, 0, 4, 6]],
  W: [[0, 6, 1, 0, 2, 4, 3, 0, 4, 6]],
  X: [
    [0, 0, 4, 6],
    [0, 6, 4, 0],
  ],
  1: [[0.6, 4.6, 2, 6, 2, 0]],
  2: [[0, 5, 1, 6, 3, 6, 4, 5, 4, 3.8, 0, 0, 4, 0]],
  3: [[0, 6, 4, 6, 2, 3.6, 3.4, 3.2, 4, 2, 4, 1, 3, 0, 1, 0, 0, 1]],
};

/** A line's points with each end drawn out by `by`, or strokes that meet at a corner would leave a nick there. */
const capped = (by: number, points: Outline): Outline => {
  const out = ([x, y]: readonly [number, number], [fx, fy]: readonly [number, number]): [number, number] => {
    const length = Math.hypot(x - fx, y - fy);
    return [x + ((x - fx) / length) * by, y + ((y - fy) / length) * by];
  };
  return [out(points[0]!, points[1]!), ...points.slice(1, -1), out(points.at(-1)!, points.at(-2)!)];
};

/** A word in thick capitals filling a box from its bottom left corner. */
export const word = (text: string, [x, y]: readonly [number, number], width: number, height: number, thick = 0.9) => {
  // Letters are 4 wide and a gap apart; the lines run inside the box's edge.
  const gap = thick * 0.75;
  const each = (width - gap * (text.length - 1)) / text.length;
  return [...text].flatMap((letter, i) =>
    LETTERS[letter]!.map((points) =>
      along(
        thick,
        capped(
          thick / 2,
          poly(...points).map(([u, v]) => [
            x + i * (each + gap) + thick / 2 + (u / 4) * (each - thick),
            y + thick / 2 + (v / 6) * (height - thick),
          ]),
        ),
      ),
    ),
  );
};

// --- The model ---

const inside = (outline: Outline, x: number, y: number) =>
  outline.reduce((within, [x1, y1], i) => {
    const [x0, y0] = outline.at(i - 1)!;
    return y0 > y !== y1 > y && x < ((x0 - x1) * (y - y1)) / (y0 - y1) + x1 ? !within : within;
  }, false);

/** Samples along each side of a voxel, and the part of them that must be covered for it to be filled. */
const SAMPLES = 5;
const COVERED = 0.45;

/** Which squares of a grid `side` across a shape fills, as `x + z * side`. */
const squares = (shapes: readonly Outline[], side: number): ReadonlySet<number> => {
  const step = 10 / side;
  const hits = new Map<number, Set<number>>();
  for (const shape of shapes) {
    const [xs, ys] = [shape.map(([x]) => x), shape.map(([, y]) => y)];
    // In samples, of which there are SAMPLES to a square.
    const from = (values: number[]) => Math.max(0, Math.floor((Math.min(...values) / step) * SAMPLES));
    const to = (values: number[]) => Math.min(side * SAMPLES, Math.ceil((Math.max(...values) / step) * SAMPLES));
    for (let j = from(ys); j < to(ys); j++)
      for (let i = from(xs); i < to(xs); i++) {
        if (!inside(shape, ((i + 0.5) / SAMPLES) * step, ((j + 0.5) / SAMPLES) * step)) continue;
        const square = Math.floor(i / SAMPLES) + Math.floor(j / SAMPLES) * side;
        // Where two shapes cross, a sample counts once.
        hits.set(square, (hits.get(square) ?? new Set()).add(i + j * side * SAMPLES));
      }
  }
  return new Set([...hits].filter(([, { size }]) => size / SAMPLES ** 2 >= COVERED).map(([square]) => square));
};

/** Kept by the parts themselves: each language draws the same ones in its own colours. */
const kept = new WeakMap<readonly Part[], readonly ReadonlySet<number>[]>();
const filled = (parts: readonly Part[], side: number) => {
  let found = kept.get(parts);
  if (!found) {
    found = parts.map(([, ...shapes]) => squares(shapes, side));
    kept.set(parts, found);
  }
  return found;
};

const KEYS: Readonly<Record<Role, Key>> = { body: "b", accent: "a", light: "l" };

export interface SymbolModel {
  readonly name: string;
  /** Body, accent and light. The stand is in the accent. */
  readonly colours: readonly [body: string, accent: string, light: string];
  readonly parts: readonly Part[];
  /** Units across, which is as high as the symbol is too. */
  readonly side: number;
  /** How round the stand's corners are: what tells one family of models from another. */
  readonly corner: number;
  readonly holds: boolean;
  readonly emblem?: false;
}

/** How far each part stands out from the one before, front and back. */
const STEP = 0.12;

/** Nothing may stick out of the model's box. */
const within = (value: number) => Math.max(0, Math.min(10, value));

export const symbolModel = ({
  name,
  colours: [body, accent, light],
  parts,
  side,
  corner,
  holds,
  emblem,
}: SymbolModel) => {
  const depth = side - 2;
  // The symbol is two units thick, with the stand's front two or more kept clear.
  const [back, front] = [1, depth - 3];
  const scale = side / 10;
  const made: Product = {
    name,
    size: { width: side, depth, height: side + 1 },
    colours: { body, accent, light },
    iconSlots: [{ name: "deck", face: "top", u: Math.floor(side / 2) - 1, v: 0, width: 2, height: 2, inset: side }],
    draw(b, p) {
      b.slab(p.accent, rounded([0.05, 0.05], [side - 0.05, depth - 0.05], corner), 0, 1, "y");
      for (const [i, [role, ...shapes]] of parts.entries()) {
        const out = Math.min(i, 7) * STEP;
        for (const shape of shapes)
          b.slab(
            p[role],
            shape.map(([x, y]) => [within(x) * scale, 1 + within(y) * scale]),
            back - out,
            front + out,
            "z",
          );
      }
      const at = [side - 1.6, 1, depth - 1.5] as const;
      b.move("blink", at, (lamp) => lamp.box(p.light, at, [at[0] + 0.7, 1.25, at[2] + 0.7], { glow: true, bevel: 0 }), {
        period: 2.4,
      });
    },
    voxels(v) {
      v.paint("a", [0, side - 1], [0, depth - 1], 0);
      for (const [i, cells] of filled(parts, side).entries())
        v.paint(KEYS[parts[i]![0]], [0, side - 1], [back, front - 1], [1, side], (x, _, z) =>
          cells.has(x + (z - 1) * side),
        );
    },
  };
  const { type, ...drawn } = product(made);
  return { ...drawn, type: { ...type, ...(holds && { holds }), ...(emblem === false && { emblem }) } };
};

/** A piece of software: its symbol, on a round-cornered stand. */
export const software = (made: Pick<SymbolModel, "name" | "colours" | "parts">) =>
  symbolModel({ ...made, side: 10, corner: 2, holds: true });
