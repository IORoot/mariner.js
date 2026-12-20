/**
 * The pen: washes of colour, and the things every drawing here is made of
 * (stonework, shingles, planks, windows), laid on a face of a model.
 */
import type { Theme } from "@mariner/core";
import type { Kit, Point } from "../../kit.ts";
import { mix } from "../../themes.ts";

export const DARK = "#3b3b3b";
/** How far detail sits proud of its surface, clear of the wobble of the line. */
export const PROUD = 0.07;
const PALE = "#f8f8f8";

export interface Paints {
  readonly stone: string;
  readonly wood: string;
  readonly paper: string;
  readonly hair: string;
  /** A role's colour, thinned so the ink shows on it. */
  wash(colour: string): string;
  /** The same, laid on thicker: roofs and trim. */
  deep(colour: string): string;
}

export const paints = ({ name }: Theme): Paints => {
  const mono = name === "mono";
  return {
    stone: mono ? "#e4e4e4" : "#e8dcc4",
    wood: mono ? "#cbcbcb" : "#cfa97c",
    paper: PALE,
    hair: mono ? "#a2a2a2" : "#a98a70",
    wash: (colour) => mix(colour, "#ffffff", mono ? 0.55 : 0.2),
    deep: (colour) => mix(colour, "#ffffff", mono ? 0.3 : 0.05),
  };
};

/** The same every run. 0 to 1. */
export const chance = (seed: number) => {
  const value = Math.sin(seed * 91.7 + 4.1) * 24634.6345;
  return value - Math.floor(value);
};

/** A flat surface: `u` runs along it, `v` up it (or towards the front, on a top), `out` off it. */
export type Face = (u: number, v: number, out?: number) => Point;

export const front =
  (z: number): Face =>
  (u, v, out = PROUD) => [u, v, z + out];
export const back =
  (z: number): Face =>
  (u, v, out = PROUD) => [u, v, z - out];
export const right =
  (x: number): Face =>
  (u, v, out = PROUD) => [x + out, v, u];
export const left =
  (x: number): Face =>
  (u, v, out = PROUD) => [x - out, v, u];
export const top =
  (y: number): Face =>
  (u, v, out = PROUD) => [u, y + out, v];

/** The four upright faces of a box, each with the run of `u` along it. */
export const walls = (min: Point, max: Point) =>
  [
    [front(max[2]), min[0], max[0]],
    [right(max[0]), min[2], max[2]],
    [back(min[2]), min[0], max[0]],
    [left(min[0]), min[2], max[2]],
  ] as const;

export const stroke = (kit: Kit, face: Face, points: readonly (readonly [number, number])[], out?: number) =>
  kit.line(points.map(([u, v]) => face(u, v, out)));

export const frame = (kit: Kit, face: Face, u0: number, v0: number, u1: number, v1: number, out?: number) =>
  stroke(
    kit,
    face,
    [
      [u0, v0],
      [u1, v0],
      [u1, v1],
      [u0, v1],
      [u0, v0],
    ],
    out,
  );

/** A small panel standing `out` off a face. */
export const panel = (
  kit: Kit,
  colour: string,
  face: Face,
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  out = 0.12,
) => {
  const a = face(u0, v0, 0);
  const b = face(u1, v1, out);
  const min = a.map((value, i) => Math.min(value, b[i]!)) as unknown as Point;
  const max = a.map((value, i) => Math.max(value, b[i]!)) as unknown as Point;
  kit.box(colour, min, max);
};

/** Scattered short ticks, the pen's way of saying rough. */
export const stipple = (kit: Kit, face: Face, u0: number, v0: number, u1: number, v1: number, count: number) => {
  for (let i = 0; i < count; i++) {
    const seed = i * 3 + u0 * 17 + v0 * 31 + u1;
    const u = u0 + 0.15 + chance(seed) * Math.max(0, u1 - u0 - 0.45);
    const v = v0 + 0.1 + chance(seed + 1) * Math.max(0, v1 - v0 - 0.2);
    stroke(kit, face, [
      [u, v],
      [u + 0.08 + chance(seed + 2) * 0.15, v + 0.03],
    ]);
  }
};

/** Stonework: only some of the stones are drawn, as an illustrator would. */
export const bricks = (kit: Kit, face: Face, u0: number, v0: number, u1: number, v1: number, share = 0.35) => {
  const [high, long] = [0.65, 1.3];
  for (let row = 0; v0 + (row + 1) * high <= v1 + 0.01; row++) {
    const v = v0 + row * high;
    for (let i = 0, u = u0 - (row % 2) * (long / 2); u < u1; i++, u += long) {
      const [from, to] = [Math.max(u, u0 + 0.08), Math.min(u + long - 0.12, u1 - 0.08)];
      // Stones at the ends of a wall are drawn more often: they make its corners.
      const corner = from <= u0 + 0.1 || to >= u1 - 0.1;
      if (to - from < 0.3 || chance(row * 13 + i * 7 + u1 * 3 + v1) > (corner ? share * 2 : share)) continue;
      frame(kit, face, from, v + 0.08, to, v + high - 0.04);
    }
  }
  stipple(kit, face, u0, v0, u1, v1, Math.round((u1 - u0) * (v1 - v0) * 0.12));
};

/** Upright boards with a nail at each end. */
export const planks = (kit: Kit, face: Face, u0: number, v0: number, u1: number, v1: number, width = 0.7) => {
  const count = Math.max(1, Math.round((u1 - u0) / width));
  for (let i = 0; i <= count; i++) {
    const u = u0 + ((u1 - u0) * i) / count;
    stroke(kit, face, [
      [u, v0],
      [u, v1],
    ]);
    if (i === count) break;
    const mid = u + (u1 - u0) / count / 2;
    for (const v of [v0 + 0.25, v1 - 0.3])
      stroke(kit, face, [
        [mid - 0.05, v],
        [mid + 0.05, v + 0.05],
      ]);
    if (chance(i + u0 + v1) > 0.5)
      stroke(kit, face, [
        [mid, v0 + (v1 - v0) * 0.35],
        [mid + 0.05, v0 + (v1 - v0) * 0.65],
      ]);
  }
};

/** A dark opening in a pale frame with a sill, barred if wide enough. */
export const window = (kit: Kit, face: Face, u: number, v: number, width: number, height: number, arched = false) => {
  const half = width / 2;
  const head = arched ? height - half : height;
  panel(kit, DARK, face, u - half, v, u + half, v + head, 0.1);
  const arch: [number, number][] = [
    [u - half - 0.15, v],
    [u - half - 0.15, v + head],
  ];
  if (arched) {
    for (let i = 1; i < 8; i++) {
      const angle = Math.PI - (i * Math.PI) / 8;
      arch.push([u + Math.cos(angle) * (half + 0.15), v + head + Math.sin(angle) * (half + 0.15)]);
    }
  }
  arch.push([u + half + 0.15, v + head], [u + half + 0.15, v]);
  stroke(kit, face, arched ? arch : [...arch, [u - half - 0.15, v]], 0.14);
  if (arched) {
    // The arch's own dark, in slices.
    for (let i = 0; i < 4; i++) {
      const y = head + (i * half) / 4;
      const w = Math.sqrt(1 - (i / 4) ** 2 * 0.9) * half;
      panel(kit, DARK, face, u - w, v + y, u + w, v + y + half / 4, 0.1);
    }
  }
  panel(kit, PALE, face, u - half - 0.25, v - 0.22, u + half + 0.25, v, 0.28);
};

export const door = (kit: Kit, paint: Paints, face: Face, u: number, v: number, width: number, height: number) => {
  const half = width / 2;
  panel(kit, paint.wood, face, u - half, v, u + half, v + height, 0.1);
  planks(kit, (a, b, out = PROUD) => face(a, b, out + 0.1), u - half, v + 0.1, u + half, v + height - 0.1, width / 3);
  frame(kit, face, u - half - 0.18, v, u + half + 0.18, v + height + 0.18);
  stroke(
    kit,
    face,
    [
      [u + half - 0.35, v + height * 0.45],
      [u + half - 0.15, v + height * 0.45],
    ],
    0.18,
  );
};

/**
 * A shingled roof over `x0..x1`, `z0..z1`, its eaves at `y`. Gabled, the ridge
 * runs front to back, so the gable shows at the front; `ridge: 0` makes a point.
 */
export const roof = (
  kit: Kit,
  colour: string,
  [x0, z0, x1, z1]: readonly [number, number, number, number],
  y: number,
  rise: number,
  shape: "gable" | "point" = "gable",
) => {
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const rows = Math.max(3, Math.round(rise / 0.55));
  /** Courses up a slope from the eave `a`-`b` to `c`-`d`, with staggered joints. */
  const slope = (a: Point, b: Point, c: Point, d: Point, normal: Point) => {
    const at = (s: number, t: number): Point => {
      const low = a.map((value, i) => value + (b[i]! - value) * s);
      const high = c.map((value, i) => value + (d[i]! - value) * s);
      return low.map((value, i) => value + (high[i]! - value) * t + normal[i]! * PROUD) as unknown as Point;
    };
    const along = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.65));
    for (let row = 0; row < rows; row++) {
      const t = row / rows;
      if (row) kit.line([at(0, t), at(1, t)]);
      for (let i = 1; i < along; i++) {
        const s = (i + (row % 2) * 0.5) / along;
        kit.line([at(s, t + 0.02), at(s, t + 0.8 / rows)]);
      }
    }
  };
  const unit = (x: number, y_: number, z: number): Point => {
    const length = Math.hypot(x, y_, z);
    return [x / length, y_ / length, z / length];
  };
  const [w, d] = [(x1 - x0) / 2, (z1 - z0) / 2];
  if (shape === "gable") {
    kit.slab(
      colour,
      [
        [x0, y],
        [x1, y],
        [cx, y + rise],
      ],
      z0,
      z1,
    );
    const [peakBack, peakFront]: [Point, Point] = [
      [cx, y + rise, z0],
      [cx, y + rise, z1],
    ];
    slope([x0, y, z0], [x0, y, z1], peakBack, peakFront, unit(-rise, w, 0));
    slope([x1, y, z1], [x1, y, z0], peakFront, peakBack, unit(rise, w, 0));
    // The barge boards and the ridge.
    for (const z of [z0 - 0.05, z1 + 0.05])
      kit.tube(
        DARK,
        [
          [x0, y, z],
          [cx, y + rise, z],
        ],
        0.13,
      );
    for (const z of [z0 - 0.05, z1 + 0.05])
      kit.tube(
        DARK,
        [
          [cx, y + rise, z],
          [x1, y, z],
        ],
        0.13,
      );
    kit.tube(
      DARK,
      [
        [cx, y + rise, z0],
        [cx, y + rise, z1],
      ],
      0.14,
    );
    return;
  }
  const peak: Point = [cx, y + rise, cz];
  kit.hull(colour, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], peak]);
  slope([x0, y, z1], [x1, y, z1], peak, peak, unit(0, d, rise));
  slope([x1, y, z1], [x1, y, z0], peak, peak, unit(rise, w, 0));
  slope([x1, y, z0], [x0, y, z0], peak, peak, unit(0, d, -rise));
  slope([x0, y, z0], [x0, y, z1], peak, peak, unit(-rise, w, 0));
};

/** The block of ground a thing is drawn on: cut earth, with its layers and pebbles. */
export const plinth = (kit: Kit, paint: Paints, x0: number, z0: number, x1: number, z1: number, height = 0.9) => {
  kit.box(paint.stone, [x0, 0, z0], [x1, height, z1]);
  for (const [face, from, to] of walls([x0, 0, z0], [x1, height, z1])) {
    const wave: [number, number][] = [];
    for (let u = from; u < to; u += 0.8) wave.push([u, height * 0.55 + (chance(u * 5 + to) - 0.5) * height * 0.25]);
    wave.push([to, height * 0.55]);
    stroke(kit, face, wave);
    stipple(kit, face, from, 0.05, to, height * 0.5, Math.round((to - from) * 1.2));
  }
  stipple(kit, top(height), x0, z0, x1, z1, Math.round((x1 - x0) * (z1 - z0) * 0.12));
};

/** Points round a circle flat on the ground. */
export const circle = (cx: number, y: number, cz: number, radius: number, from = 0, to = Math.PI * 2): Point[] => {
  const steps = Math.max(4, Math.round(((to - from) * radius) / 0.6));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const angle = from + ((to - from) * i) / steps;
    return [cx + Math.sin(angle) * radius, y, cz + Math.cos(angle) * radius];
  });
};

/** Stonework round a tower or drum. */
export const rounds = (kit: Kit, cx: number, cz: number, radius: number, y0: number, y1: number, share = 0.4) => {
  const [high, long] = [0.65, 1.3];
  const around = Math.round((Math.PI * 2 * radius) / long);
  for (let row = 0; y0 + (row + 1) * high <= y1 + 0.01; row++) {
    for (let i = 0; i < around; i++) {
      if (chance(row * 29 + i * 5 + y1 + radius) > share) continue;
      const from = ((i + (row % 2) * 0.5) / around) * Math.PI * 2;
      const to = from + (Math.PI * 2 * 0.85) / around;
      const [low, up] = [y0 + row * high + 0.08, y0 + (row + 1) * high - 0.05];
      const under = circle(cx, low, cz, radius + PROUD, from, to);
      const over = circle(cx, up, cz, radius + PROUD, from, to);
      kit.line([...under, ...over.reverse(), under[0]!]);
    }
  }
};
