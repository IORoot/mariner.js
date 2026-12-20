/** What this style is built from: rounded pods, portholes, water screens and growing things. */
import type { Kit, Options, Point } from "../../kit.ts";
import { mix } from "../../themes.ts";

export const INK = "#34504a";
export const HULL = "#f1f2e8";
export const SAGE = "#b7c8bd";
export const SLATE = "#6e8b85";
export const DARK = "#47625e";
export const ORANGE = "#ee8a45";
export const WATER = "#55c3c2";
export const LEAVES = ["#7fa85a", "#a3c46e", "#5d8a58", "#bcd283"] as const;
const SOIL = "#6f8f4f";

type Outline = [number, number][];

/** The same numbers every run, from 0 to 1. */
export const chance = (seed: number) => {
  const value = Math.sin(seed * 91.7 + 13.1) * 43758.5453;
  return value - Math.floor(value);
};

/** A rectangle with round corners. */
export const rounded = (u0: number, v0: number, u1: number, v1: number, radius: number): Outline => {
  const r = Math.max(0.01, Math.min(radius, (u1 - u0) / 2.01, (v1 - v0) / 2.01));
  const corners = [
    [u1 - r, v1 - r],
    [u0 + r, v1 - r],
    [u0 + r, v0 + r],
    [u1 - r, v0 + r],
  ] as const;
  return corners.flatMap(([u, v], quarter) =>
    [0, 1, 2, 3, 4].map((step): [number, number] => {
      const a = ((quarter + step / 4) * Math.PI) / 2;
      return [u + Math.cos(a) * r, v + Math.sin(a) * r];
    }),
  );
};

/** The soft gradient everything is shaded with: cooler towards the bottom. */
export const soft = (colour: string, by = 0.3): Options => ({
  fade: { colour: mix(colour, "#5f8c86", by), along: [0, -1, 0] },
});

/** An upright casing, round in plan. */
export const pod = (
  kit: Kit,
  colour: string,
  [x0, y0, z0]: Point,
  [x1, y1, z1]: Point,
  radius = 1,
  options?: Options,
) => kit.prism(colour, rounded(x0, z0, x1, z1, radius), y0, y1, { ...soft(colour), ...options });

/** A face of a pod: `u` runs along it, `v` up it, `out` off it. */
export interface Face {
  readonly axis: "x" | "z";
  readonly off: number;
  at(u: number, v: number, out?: number): Point;
}
export const front = (z: number): Face => ({ axis: "z", off: z, at: (u, v, out = 0) => [u, v, z + out] });
export const side = (x: number): Face => ({ axis: "x", off: x, at: (u, v, out = 0) => [x + out, v, u] });

/** A round-cornered plate on a face. */
export const plate = (
  kit: Kit,
  colour: string,
  face: Face,
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  radius = 0.3,
  out = 0.12,
  options?: Options,
) =>
  kit.slab(colour, rounded(u0, v0, u1, v1, radius), face.off - 0.05, face.off + out, {
    axis: face.axis,
    ...soft(colour, 0.22),
    ...options,
  });

export const disc = (
  kit: Kit,
  colour: string,
  face: Face,
  u: number,
  v: number,
  radius: number,
  out = 0.14,
  options?: Options,
) => kit.cylinder(colour, face.at(u, v, out / 2), radius, out, { axis: face.axis, sides: 20, ...options });

/** A screen full of turquoise, with a glint and a few readings. */
export const screen = (kit: Kit, face: Face, u0: number, v0: number, u1: number, v1: number, colour = WATER) => {
  plate(kit, DARK, face, u0, v0, u1, v1, 0.45, 0.14);
  plate(kit, colour, face, u0 + 0.22, v0 + 0.22, u1 - 0.22, v1 - 0.22, 0.25, 0.2, {
    surface: "glow",
    fade: { colour: mix(colour, "#eafff6", 0.55), along: [1, 1, 0] },
  });
  const [w, h] = [u1 - u0, v1 - v0];
  kit.line([
    face.at(u0 + w * 0.22, v0 + h * 0.38, 0.23),
    face.at(u0 + w * 0.42, v0 + h * 0.62, 0.23),
    face.at(u0 + w * 0.58, v0 + h * 0.45, 0.23),
    face.at(u0 + w * 0.78, v0 + h * 0.68, 0.23),
  ]);
};

/** A thick round window onto water. */
export const porthole = (kit: Kit, face: Face, u: number, v: number, radius: number, glass = WATER, rim = HULL) => {
  disc(kit, rim, face, u, v, radius, 0.24, soft(rim));
  disc(kit, DARK, face, u, v, radius * 0.74, 0.3);
  disc(kit, glass, face, u, v, radius * 0.6, 0.36, {
    surface: "glow",
    fade: { colour: "#e4fbf2", along: [0.4, 1, 0] },
  });
  disc(kit, "#ffffff", face, u - radius * 0.22, v + radius * 0.22, radius * 0.13, 0.4, {
    surface: "glow",
    edges: false,
  });
};

/** Slots. */
export const slots = (kit: Kit, face: Face, u0: number, v: number, u1: number, count: number, gap = 0.45) => {
  for (let i = 0; i < count; i++) plate(kit, SLATE, face, u0, v + i * gap, u1, v + i * gap + 0.2, 0.1, 0.07);
};

/** A small lit button. */
export const knob = (kit: Kit, face: Face, u: number, v: number, radius = 0.25, colour = ORANGE) =>
  disc(kit, colour, face, u, v, radius, 0.18);

/**
 * Bubbles rising up a face, `count` of them `step` apart: each climbs to where
 * the next one started, so the stream never seems to restart.
 */
export const bubbles = (
  kit: Kit,
  spots: readonly Point[],
  step: number,
  period = 1.8,
  colour = "#ffffff",
  radius = 0.22,
  count = 3,
) =>
  kit.animate(
    "slide",
    [0, 0, 0],
    (stream) => {
      for (const [x, y, z] of spots) {
        for (let i = 0; i < count; i++)
          stream.sphere(colour, [x + (i % 2 ? radius : -radius), y + i * step, z], radius * (1 - (i % 3) * 0.18), {
            detail: 1,
            surface: "glow",
            edges: false,
          });
      }
    },
    { period, by: [0, step, 0] },
  );

/** Lit buttons on a face that blink together. */
export const lamps = (
  kit: Kit,
  face: Face,
  spots: readonly (readonly [number, number])[],
  radius: number,
  colour: string,
  period = 2,
) =>
  kit.animate(
    "blink",
    [0, 0, 0],
    (on) => {
      for (const [u, v] of spots) disc(on, colour, face, u, v, radius, 0.22, { surface: "glow", edges: false });
    },
    { period },
  );

/** A round bunch of foliage, `r` across. */
export const bush = (kit: Kit, x: number, y: number, z: number, r: number, seed = 1) => {
  const leaf = (dx: number, dy: number, dz: number, size: number, i: number) => {
    const colour = LEAVES[Math.floor(chance(seed + i) * LEAVES.length)]!;
    kit.sphere(colour, [x + dx * r, y + dy * r, z + dz * r], r * size, {
      detail: 1,
      scale: [1, 0.8, 1],
      edges: false,
      ...soft(colour, 0.45),
    });
  };
  leaf(0, 0.55, 0, 0.75, 0);
  leaf(0.65, 0.3, 0.2, 0.5, 1);
  leaf(-0.55, 0.3, 0.35, 0.52, 2);
  leaf(0.1, 0.35, 0.65, 0.42, 3);
  leaf(-0.15, 1, -0.1, 0.4, 4);
};

/** A flat scalloped mat of moss, lying at `y`, freckled with lighter leaves. */
export const moss = (kit: Kit, x: number, y: number, z: number, rx: number, rz: number, seed: number) => {
  const outline = Array.from({ length: 28 }, (_, i): [number, number] => {
    const a = (i / 28) * Math.PI * 2;
    const r = 0.86 + Math.abs(Math.sin(a * 4 + seed)) * 0.22 + chance(seed + i) * 0.08;
    return [x + Math.cos(a) * rx * r, z + Math.sin(a) * rz * r];
  });
  const top = y + 0.07 + chance(seed + 3) * 0.03;
  kit.prism(chance(seed) > 0.5 ? "#9dbd6a" : "#8bb063", outline, y - 0.02, top, { edges: false });
  for (let i = 0; i < 4; i++) {
    const at: Point = [
      x + (chance(seed + i * 2.3) - 0.5) * rx * 1.2,
      top,
      z + (chance(seed + i * 4.1) - 0.5) * rz * 1.2,
    ];
    kit.sphere(LEAVES[i % 2 ? 3 : 2], at, 0.22, { detail: 1, scale: [1.2, 0.35, 0.9], edges: false });
  }
};

/** A vine hanging from `top` down a face, leaves alternating. */
export const vine = (kit: Kit, face: Face, u: number, top: number, length: number, seed: number, out = 0.12) => {
  const at = (t: number) => face.at(u + Math.sin(t * 5 + seed) * 0.18, top - t * length, out);
  kit.tube(SOIL, [at(0), at(0.33), at(0.66), at(1)], 0.07);
  const steps = Math.max(2, Math.round(length / 0.55));
  for (let i = 1; i <= steps; i++) {
    const [x, y, z] = at(i / steps);
    const way = i % 2 ? 0.2 : -0.2;
    const colour = LEAVES[(i + Math.floor(seed)) % LEAVES.length]!;
    const flat: Point = face.axis === "z" ? [1, 0.75, 0.45] : [0.45, 0.75, 1];
    kit.sphere(colour, face.axis === "z" ? [x + way, y, z] : [x, y, z + way], i === steps ? 0.22 : 0.3, {
      detail: 1,
      scale: flat,
      edges: false,
    });
  }
};

/** The soft shadow a pod stands in. */
export const shadow = (kit: Kit, x0: number, z0: number, x1: number, z1: number) =>
  kit.prism("#3f6f66", rounded(x0 - 0.5, z0 + 0.1, x1 + 0.1, z1 + 0.5, 1.6), 0.02, 0.05, {
    surface: "glass",
    edges: false,
  });

/** A rounded base the machinery sits on. */
export const plinth = (kit: Kit, width: number, depth: number, height = 0.9, colour = SAGE, inset = 0.2) => {
  shadow(kit, inset, inset, width - inset, depth - inset);
  pod(kit, colour, [inset, 0, inset], [width - inset, height, depth - inset], 1.3);
};
