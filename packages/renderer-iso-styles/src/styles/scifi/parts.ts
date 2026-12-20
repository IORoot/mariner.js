/**
 * What this style's machines are made of: rounded casings, the dark works under
 * them, and the screens, keys, lamps and hoses that cover them. Small things go
 * without inked edges, so that they stay legible when the diagram is zoomed out.
 */
import type { Axis, Kit, Point } from "../../kit.ts";
import { mix } from "../../themes.ts";

export const INK = "#1b2431";
export const CREAM = "#efebdb";
export const HULL = "#93bcbb";
export const SEAFOAM = "#9fd6b4";
export const DARK = "#3b4a57";
export const MECH = "#5a707c";
export const STEEL = "#8fa4ab";
export const SCREEN = "#d3f2ea";
export const RED = "#e8606c";
export const GREEN = "#62d98d";
export const AMBER = "#f3b95f";

export const shade = (colour: string, by = 0.22) => mix(colour, "#2a3a55", by);
export const light = (colour: string, by = 0.35) => mix(colour, "#fbf8ea", by);

/** A face of a machine: `u` runs along it, `v` up it (towards the front, on a top). */
export interface Face {
  readonly axis: Axis;
  at(u: number, v: number, out?: number): Point;
}
export const front = (z: number): Face => ({ axis: "z", at: (u, v, out = 0) => [u, v, z + out] });
/** The right side; `u` runs from the front towards the back. */
export const side = (x: number): Face => ({ axis: "x", at: (u, v, out = 0) => [x + out, v, -u] });
export const top = (y: number): Face => ({ axis: "y", at: (u, v, out = 0) => [u, y + out, v] });

/** A thin slab on a face, `out` proud of it. */
export const plate = (
  kit: Kit,
  colour: string,
  face: Face,
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  out = 0.1,
  glow = false,
  edges = false,
) => {
  const [a, b] = [face.at(u0, v0, -0.04), face.at(u1, v1, out)];
  const min = a.map((value, i) => Math.min(value, b[i]!)) as unknown as Point;
  const max = a.map((value, i) => Math.max(value, b[i]!)) as unknown as Point;
  kit.box(colour, min, max, { bevel: 0, edges, surface: glow ? "glow" : "solid" });
};

export const disc = (
  kit: Kit,
  colour: string,
  face: Face,
  u: number,
  v: number,
  radius: number,
  out = 0.12,
  glow = false,
) =>
  kit.cylinder(colour, face.at(u, v, out / 2), radius, out, {
    axis: face.axis,
    sides: 10,
    edges: false,
    surface: glow ? "glow" : "solid",
  });

export const stroke = (kit: Kit, face: Face, points: readonly (readonly [number, number])[], out = 0.03) =>
  kit.line(points.map(([u, v]) => face.at(u, v, out)));

const corners = (u0: number, v0: number, u1: number, v1: number, r: number): [number, number][] =>
  (
    [
      [u1 - r, v1 - r],
      [u0 + r, v1 - r],
      [u0 + r, v0 + r],
      [u1 - r, v0 + r],
    ] as const
  ).flatMap(([u, v], quarter) =>
    [0, 1, 2, 3, 4].map((step): [number, number] => {
      const a = ((quarter + step / 4) * Math.PI) / 2;
      return [u + Math.cos(a) * r, v + Math.sin(a) * r];
    }),
  );

/**
 * A moulded casing, inked round and shading towards its foot. `round` says which
 * way its corners turn: seen from above (`y`), from the front (`z`) or the side (`x`).
 */
export const casing = (kit: Kit, colour: string, min: Point, max: Point, radius = 0.6, round: Axis = "y") => {
  const fade = { colour: shade(colour, 0.26), along: [0, -1, 0] as Point };
  const [x0, y0, z0] = min;
  const [x1, y1, z1] = max;
  const fit = (a: number, b: number) => Math.min(radius, a / 2.1, b / 2.1);
  if (round === "y") kit.prism(colour, corners(x0, z0, x1, z1, fit(x1 - x0, z1 - z0)), y0, y1, { fade });
  else if (round === "z") kit.slab(colour, corners(x0, y0, x1, y1, fit(x1 - x0, y1 - y0)), z0, z1, { fade });
  else kit.slab(colour, corners(z0, y0, z1, y1, fit(z1 - z0, y1 - y0)), x0, x1, { axis: "x", fade });
};

/** A dark skid with a pale rim, red ticks and a port: what a machine stands on. */
export const skid = (kit: Kit, x0: number, z0: number, x1: number, z1: number, colour = HULL) => {
  casing(kit, DARK, [x0 + 0.3, 0, z0 + 0.3], [x1 - 0.3, 0.45, z1 - 0.3], 0.8);
  casing(kit, colour, [x0, 0.4, z0], [x1, 1.2, z1], 1.1);
  casing(kit, CREAM, [x0 + 0.35, 1.15, z0 + 0.35], [x1 - 0.35, 1.4, z1 - 0.35], 0.8);
  const face = front(z1);
  for (let u = x0 + 1.4; u < x1 - 1; u += 2.6) plate(kit, RED, face, u, 0.6, u + 0.22, 1.05);
  plate(kit, DARK, face, (x0 + x1) / 2 - 0.2, 0.55, (x0 + x1) / 2 + 0.9, 0.95);
  plate(kit, DARK, side(x1), -(z0 + z1) / 2 - 0.8, 0.6, -(z0 + z1) / 2 + 0.8, 0.95);
};

/** A lit panel in a dark bezel, filled with readouts: lines of text and a little chart. */
export const screen = (kit: Kit, face: Face, u0: number, v0: number, u1: number, v1: number, colour = SCREEN) => {
  plate(kit, DARK, face, u0, v0, u1, v1, 0.16, false, true);
  const rim = Math.min(0.3, (u1 - u0) / 9, (v1 - v0) / 9);
  plate(kit, colour, face, u0 + rim, v0 + rim, u1 - rim, v1 - rim, 0.2, true);
  const [w, h] = [u1 - u0 - rim * 2, v1 - v0 - rim * 2];
  const rows = Math.max(1, Math.floor(h / 0.55));
  for (let i = 0; i < rows; i++) {
    const v = v0 + rim + ((i + 0.35) * h) / rows;
    const length = w * [0.7, 0.45, 0.6, 0.35, 0.55][i % 5]!;
    plate(
      kit,
      i % 4 === 1 ? RED : "#5f9c9c",
      face,
      u0 + rim + w * 0.08,
      v,
      u0 + rim + w * 0.08 + length * 0.62,
      v + 0.16,
      0.23,
      true,
    );
  }
  if (w < 1.8) return;
  for (let i = 0; i < 3; i++) {
    const u = u1 - rim - w * 0.08 - (3 - i) * w * 0.08;
    plate(
      kit,
      i === 2 ? AMBER : "#4f8f8a",
      face,
      u,
      v0 + rim + h * 0.12,
      u + w * 0.055,
      v0 + rim + h * [0.4, 0.62, 0.8][i]!,
      0.23,
      true,
    );
  }
};

/** A keypad: a dark tray of caps, a few of them red or green. */
export const keys = (kit: Kit, face: Face, u: number, v: number, columns: number, rows: number, step = 0.55) => {
  plate(kit, DARK, face, u - 0.15, v - 0.15, u + columns * step + 0.02, v + rows * step + 0.02, 0.09);
  for (let i = 0; i < columns; i++) {
    for (let j = 0; j < rows; j++) {
      const pick = (i * 3 + j * 5) % 7;
      const colour = pick === 2 ? RED : pick === 5 ? GREEN : CREAM;
      plate(kit, colour, face, u + i * step, v + j * step, u + (i + 0.72) * step, v + (j + 0.72) * step, 0.19);
    }
  }
};

/** A row of little indicator lamps, green with the odd red one. With a `period`, every other one blinks. */
export const leds = (
  kit: Kit,
  face: Face,
  u: number,
  v: number,
  count: number,
  step = 0.5,
  size = 0.26,
  period = 0,
) => {
  plate(kit, DARK, face, u - 0.15, v - 0.12, u + (count - 1) * step + size + 0.15, v + size + 0.12, 0.08);
  const lamps = (on: Kit, odd?: number) => {
    for (let i = 0; i < count; i++) {
      if (odd === undefined || i % 2 === odd)
        plate(on, i % 3 === 1 ? RED : GREEN, face, u + i * step, v, u + i * step + size, v + size, 0.15, true);
    }
  };
  if (!period) return lamps(kit);
  lamps(kit, 0);
  kit.animate("blink", [0, 0, 0], (on) => lamps(on, 1), { period });
};

/** A bright bar running down a screen that faces front, over and over. */
export const scan = (kit: Kit, face: Face, u0: number, v0: number, u1: number, v1: number, period = 3) =>
  kit.animate(
    "slide",
    [0, 0, 0],
    (bar) => plate(bar, "#ffffff", face, u0 + 0.3, v1 - 0.55, u1 - 0.3, v1 - 0.35, 0.27, true),
    { period, by: [0, v0 - v1 + 0.9, 0] },
  );

/** A dark louvred panel. */
export const grille = (kit: Kit, face: Face, u0: number, v0: number, u1: number, v1: number) => {
  plate(kit, DARK, face, u0, v0, u1, v1, 0.08, false, true);
  for (let v = v0 + 0.3; v < v1 - 0.2; v += 0.45) plate(kit, STEEL, face, u0 + 0.2, v, u1 - 0.2, v + 0.16, 0.13);
};

/** A label sticker with print on it. */
export const sticker = (kit: Kit, face: Face, u0: number, v0: number, u1: number, v1: number) => {
  plate(kit, CREAM, face, u0, v0, u1, v1, 0.09);
  for (let v = v0 + 0.22, i = 0; v < v1 - 0.2; v += 0.34, i++)
    plate(kit, i ? DARK : RED, face, u0 + 0.2, v, u0 + 0.2 + (u1 - u0 - 0.4) * (i % 2 ? 0.6 : 0.9), v + 0.1, 0.11);
};

export const bolts = (kit: Kit, face: Face, u0: number, v0: number, u1: number, v1: number, inset = 0.4) => {
  for (const u of [u0 + inset, u1 - inset])
    for (const v of [v0 + inset, v1 - inset]) disc(kit, DARK, face, u, v, 0.14, 0.07);
};

/** A panel seam with a notch in it. */
export const seam = (kit: Kit, face: Face, u0: number, u1: number, v: number) => {
  const mid = (u0 + u1) / 2;
  stroke(kit, face, [
    [u0, v],
    [mid, v],
    [mid + 0.35, v + 0.35],
    [u1, v + 0.35],
  ]);
};

/** A hose, with a collar where it leaves and arrives. */
export const hose = (kit: Kit, points: readonly Point[], radius = 0.25, colour = DARK) => {
  kit.tube(colour, points, radius);
  for (const end of [points[0]!, points.at(-1)!]) kit.sphere(STEEL, end, radius * 1.6, { detail: 0, edges: false });
};

/** The dark works: a core with pipes and pistons down its front and side. */
export const mech = (kit: Kit, min: Point, max: Point) => {
  const [x0, y0, z0] = min;
  const [x1, y1, z1] = max;
  kit.box(DARK, min, [x1 - 0.3, y1, z1 - 0.3], { bevel: 0 });
  const mid = (y0 + y1) / 2;
  const height = y1 - y0;
  for (let x = x0 + 0.6, i = 0; x < x1 - 0.5; x += 1.15, i++) {
    if (i % 3 === 2) plate(kit, STEEL, front(z1 - 0.3), x - 0.4, mid - height * 0.2, x + 0.4, mid + height * 0.3, 0.2);
    else {
      kit.cylinder(MECH, [x, mid, z1 - 0.25], 0.25, height, { sides: 8, edges: false });
      kit.cylinder(i % 2 ? AMBER : STEEL, [x, y0 + height * 0.7, z1 - 0.25], 0.34, 0.25, { sides: 8, edges: false });
    }
  }
  for (let z = z0 + 0.6; z < z1 - 0.8; z += 1.15)
    kit.cylinder(MECH, [x1 - 0.25, mid, z], 0.25, height, { sides: 8, edges: false });
  disc(kit, RED, side(x1 - 0.05), -z1 + 1, mid, 0.3, 0.2, true);
};

/** A thin aerial or post with a bead on top. */
export const aerial = (kit: Kit, x: number, y: number, z: number, height: number, bead = RED, blinks = true) => {
  kit.cylinder(DARK, [x, y + 0.2, z], 0.35, 0.4, { sides: 8 });
  kit.cylinder(STEEL, [x, y + height / 2, z], 0.13, height, { sides: 6, edges: false });
  const lamp = (on: Kit) => on.sphere(bead, [x, y + height, z], 0.36, { surface: "glow", detail: 1, edges: false });
  if (blinks) kit.animate("blink", [0, 0, 0], lamp, { period: 1.6 });
};
