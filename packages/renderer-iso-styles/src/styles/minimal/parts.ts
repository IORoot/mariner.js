/** What this style's objects are made of: pale lots, flat-roofed blocks, tiny windows and little vehicles. */
import type { Kit, Point } from "../../kit.ts";

export const WHITE = "#ffffff";
export const PALE = "#cfe0ef";
export const STONE = "#e6ebf1";
export const BLUE = "#2f7db5";
export const NAVY = "#14568a";
export const GLASS = "#3f7fb0";
export const YELLOW = "#f7c531";
export const DARK = "#27405c";
export const SKIN = "#f5cfb0";

/** The same every run. 0 to 1. */
export const chance = (seed: number) => {
  const value = Math.sin(seed * 91.7 + 4.1) * 24634.6345;
  return value - Math.floor(value);
};

/** A wall to decorate: `u` runs along it, `v` up it, `out` off it. */
export type Face = (u: number, v: number, out: number) => Point;
export const front =
  (z: number): Face =>
  (u, v, out) => [u, v, z + out];
export const back =
  (z: number): Face =>
  (u, v, out) => [u, v, z - out];
export const right =
  (x: number): Face =>
  (u, v, out) => [x + out, v, u];
export const left =
  (x: number): Face =>
  (u, v, out) => [x - out, v, u];
export const top =
  (y: number): Face =>
  (u, v, out) => [u, y + out, v];

/** A flat patch standing just off a face, without edges of its own unless asked. */
export const patch = (
  kit: Kit,
  colour: string,
  face: Face,
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  out = 0.06,
  edges = false,
) => {
  const [a, b] = [face(u0, v0, 0), face(u1, v1, out)];
  const min = a.map((value, i) => Math.min(value, b[i]!)) as unknown as Point;
  const max = a.map((value, i) => Math.max(value, b[i]!)) as unknown as Point;
  kit.box(colour, min, max, { edges });
};

export const stroke = (kit: Kit, face: Face, points: readonly (readonly [number, number])[], out = 0.1) =>
  kit.line(points.map(([u, v]) => face(u, v, out)));

/** Rows of tiny windows over part of a face, a few of them lit. */
export const windows = (
  kit: Kit,
  face: Face,
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  {
    wide = 0.45,
    high = 0.6,
    glass = GLASS,
    lit = 0.14,
  }: { wide?: number; high?: number; glass?: string; lit?: number } = {},
) => {
  const cols = Math.max(1, Math.floor((u1 - u0) / (wide * 1.6)));
  const rows = Math.max(1, Math.floor((v1 - v0) / (high * 1.55)));
  const [du, dv] = [(u1 - u0) / cols, (v1 - v0) / rows];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const [u, v] = [u0 + (col + 0.5) * du, v0 + (row + 0.5) * dv];
      const colour = chance(row * 13 + col * 7 + u0 * 3 + v1 * 5) < lit ? YELLOW : glass;
      patch(kit, colour, face, u - wide / 2, v - high / 2, u + wide / 2, v + high / 2);
    }
  }
};

type Plot = readonly [x0: number, z0: number, x1: number, z1: number];

/** The four walls of a plot, each with the run of `u` along it. */
export const walls = ([x0, z0, x1, z1]: Plot) =>
  [
    [front(z1), x0, x1],
    [right(x1), z0, z1],
    [back(z0), x0, x1],
    [left(x0), z0, z1],
  ] as const;

/** Windows all round a block. */
export const glaze = (
  kit: Kit,
  [x0, z0, x1, z1]: Plot,
  y0: number,
  y1: number,
  options?: Parameters<typeof windows>[6],
) => {
  for (const [face, from, to] of walls([x0, z0, x1, z1])) windows(kit, face, from + 0.2, y0, to - 0.2, y1, options);
};

/** A flat roof: a coping round the top with a sunken deck. */
export const roof = (kit: Kit, rim: string, deck: string, [x0, z0, x1, z1]: Plot, y: number) => {
  kit.box(rim, [x0 - 0.15, y, z0 - 0.15], [x1 + 0.15, y + 0.3, z1 + 0.15]);
  kit.box(deck, [x0 + 0.3, y + 0.3, z0 + 0.3], [x1 - 0.3, y + 0.34, z1 - 0.3]);
};

/** A plain block from the ground up with its roof and windows. */
export const block = (
  kit: Kit,
  wall: string,
  rim: string,
  plot: Plot,
  y0: number,
  y1: number,
  options?: Parameters<typeof windows>[6],
) => {
  const [x0, z0, x1, z1] = plot;
  kit.box(wall, [x0, y0, z0], [x1, y1, z1]);
  if (y1 - y0 > 1) glaze(kit, plot, y0 + 0.35, y1 - 0.25, options);
  roof(kit, rim, STONE, plot, y1);
};

/** The height of a lot's top. */
export const LOT = 0.45;

/** The object's own base: a pale paved lot with a white kerb road. */
export const lot = (kit: Kit, width: number, depth: number) => {
  kit.box(STONE, [0, 0, 0], [width, LOT - 0.05, depth]);
  kit.box(WHITE, [0.3, LOT - 0.05, 0.3], [width - 0.3, LOT, depth - 0.3], { edges: false });
};

/** A vertical mast with a yellow tip, which blinks if `period` is given. */
export const mast = (kit: Kit, x: number, z: number, y0: number, y1: number, period?: number) => {
  kit.cylinder(DARK, [x, (y0 + y1) / 2, z], 0.08, y1 - y0, { sides: 6, edges: false });
  for (const at of [0.55, 0.78]) kit.torus(DARK, [x, y0 + (y1 - y0) * at, z], 0.26, 0.05);
  const tip = (part: Kit) => part.sphere(YELLOW, [x, y1, z], 0.3, { surface: "glow" });
  if (period) kit.animate("blink", [x, y1, z], tip, { period });
  else tip(kit);
};

/** An air unit or hatch on a roof. */
export const unit = (kit: Kit, x: number, y: number, z: number, width = 0.9, depth = 0.7) => {
  kit.box(PALE, [x, y, z], [x + width, y + 0.45, z + depth]);
  kit.box(DARK, [x + 0.15, y + 0.45, z + 0.15], [x + width - 0.15, y + 0.5, z + depth - 0.15], { edges: false });
};

/** A fan's blades, turning flat on a roof. */
export const fan = (kit: Kit, x: number, y: number, z: number, radius = 0.45, period = 1.5) =>
  kit.animate(
    "spin",
    [x, y, z],
    (part) => {
      part.box(DARK, [x - radius, y, z - 0.09], [x + radius, y + 0.09, z + 0.09], { edges: false });
      part.box(DARK, [x - 0.09, y, z - radius], [x + 0.09, y + 0.09, z + radius], { edges: false });
    },
    { period },
  );

/** A delivery van nosing towards +x, its back left corner at `x`, `z`. */
export const van = (kit: Kit, colour: string, x: number, y: number, z: number) => {
  kit.box(colour, [x, y + 0.3, z], [x + 1.7, y + 1.55, z + 1.2]);
  kit.slab(
    WHITE,
    [
      [x + 1.7, y + 0.3],
      [x + 2.6, y + 0.3],
      [x + 2.6, y + 0.85],
      [x + 2.3, y + 1.35],
      [x + 1.7, y + 1.35],
    ],
    z,
    z + 1.2,
  );
  patch(kit, DARK, front(z + 1.2), x + 1.85, y + 0.85, x + 2.3, y + 1.2);
  patch(kit, DARK, right(x + 2.45), z + 0.15, y + 0.85, z + 1.05, y + 1.1);
  for (const dx of [0.45, 2.05])
    for (const dz of [0.05, 1.15]) kit.cylinder(DARK, [x + dx, y + 0.3, z + dz], 0.3, 0.22, { axis: "z", sides: 10 });
};
