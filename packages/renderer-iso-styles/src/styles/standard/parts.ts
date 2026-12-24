/** The few shapes this style's symbols are drawn with: flat glyphs on a front or top face. */
import type { Kit } from "../../kit.ts";

export const WHITE = "#ffffff";
export const DARK = "#3d4654";
export const MID = "#8b95a3";

export type Outline = readonly (readonly [number, number])[];

/** A glyph is flat, exact colour and uninked, so that it stays crisp. */
const FLAT = { surface: "glow", edges: false } as const;

/** A glyph on an upright face at `z`: `[x, y]` corners. */
export const front = (kit: Kit, colour: string, z: number, outline: Outline, out = 0.12) =>
  kit.slab(colour, outline, z - 0.05, z + out, FLAT);

/** A glyph lying on a top face at `y`: `[x, z]` corners. */
export const top = (kit: Kit, colour: string, y: number, outline: Outline, out = 0.08) =>
  kit.prism(colour, outline, y - 0.05, y + out, FLAT);

export const rect = (u0: number, v0: number, u1: number, v1: number): Outline => [
  [u0, v0],
  [u1, v0],
  [u1, v1],
  [u0, v1],
];

export const circle = (u: number, v: number, radius: number, sides = 24): Outline =>
  Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * Math.PI * 2;
    return [u + Math.cos(a) * radius, v + Math.sin(a) * radius] as const;
  });

export const rounded = (u0: number, v0: number, u1: number, v1: number, r: number): Outline =>
  (
    [
      [u1 - r, v1 - r, 0],
      [u0 + r, v1 - r, 1],
      [u0 + r, v0 + r, 2],
      [u1 - r, v0 + r, 3],
    ] as const
  ).flatMap(([u, v, quarter]) =>
    Array.from({ length: 7 }, (_, i) => {
      const a = ((quarter + i / 6) * Math.PI) / 2;
      return [u + Math.cos(a) * r, v + Math.sin(a) * r] as const;
    }),
  );

/** A straight stroke, its ends squared off half a width past the points. */
export const stroke = (
  [au, av]: readonly [number, number],
  [bu, bv]: readonly [number, number],
  width: number,
): Outline => {
  const long = Math.hypot(bu - au, bv - av);
  const [du, dv] = [((bu - au) / long) * (width / 2), ((bv - av) / long) * (width / 2)];
  return [
    [au - du + dv, av - dv - du],
    [bu + du + dv, bv + dv - du],
    [bu + du - dv, bv + dv + du],
    [au - du - dv, av - dv + du],
  ];
};

/** An arrow from `a` to its tip at `b`. */
export const arrow = (
  [au, av]: readonly [number, number],
  [bu, bv]: readonly [number, number],
  width: number,
  head = width * 2.6,
): Outline => {
  const long = Math.hypot(bu - au, bv - av);
  const [du, dv] = [(bu - au) / long, (bv - av) / long];
  const at = (along: number, across: number) => [au + du * along - dv * across, av + dv * along + du * across] as const;
  const neck = long - head * 0.85;
  return [
    at(0, -width / 2),
    at(neck, -width / 2),
    at(neck, -head / 2),
    at(long, 0),
    at(neck, head / 2),
    at(neck, width / 2),
    at(0, width / 2),
  ];
};

/** The letters the symbols need, as strokes in a 1 x 1 box, y up. */
const LETTERS: Readonly<Record<string, readonly (readonly (readonly [number, number])[])[]>> = {
  D: [
    [
      [0, 0],
      [0, 1],
      [0.6, 1],
      [1, 0.7],
      [1, 0.3],
      [0.6, 0],
      [0, 0],
    ],
  ],
  N: [
    [
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
    ],
  ],
  S: [
    [
      [1, 0.85],
      [0.75, 1],
      [0.25, 1],
      [0, 0.8],
      [0.2, 0.55],
      [0.8, 0.45],
      [1, 0.2],
      [0.75, 0],
      [0.25, 0],
      [0, 0.15],
    ],
  ],
  V: [
    [
      [0, 1],
      [0.5, 0],
      [1, 1],
    ],
  ],
  M: [
    [
      [0, 0],
      [0, 1],
      [0.5, 0.4],
      [1, 1],
      [1, 0],
    ],
  ],
};

/** Capitals centred on `u`, standing on `v`, `tall` high, on an upright face at `z`. */
export const letters = (kit: Kit, colour: string, z: number, text: string, u: number, v: number, tall: number) => {
  const [wide, gap, width] = [tall * 0.62, tall * 0.36, tall * 0.18];
  const left = u - (text.length * wide + (text.length - 1) * gap) / 2;
  [...text].forEach((letter, n) => {
    const x = left + n * (wide + gap);
    for (const path of LETTERS[letter]!) {
      const points = path.map(([a, b]) => [x + a * wide, v + b * tall] as const);
      points.slice(1).forEach((to, i) => {
        front(kit, colour, z, stroke(points[i]!, to, width));
      });
    }
  });
};

/** A faint contact shadow under a footprint. */
export const shadow = (kit: Kit, x0: number, z0: number, x1: number, z1: number, r = 0.6) => {
  for (const [i, grow] of [0.1, 0.35, 0.65].entries()) {
    const outline = rounded(x0 - grow + 0.25, z0 - grow + 0.1, x1 + grow + 0.25, z1 + grow + 0.1, r + grow);
    kit.prism("#1d2a44", outline, 0.01 + i * 0.002, 0.011 + i * 0.002, { surface: "glass", edges: false });
  }
};

/** A shadowed case. */
export const body = (
  kit: Kit,
  colour: string,
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  bevel = 0.2,
) => {
  if (y0 < 0.5) shadow(kit, x0, z0, x1, z1);
  kit.box(colour, [x0, y0, z0], [x1, y1, z1], { bevel });
};
