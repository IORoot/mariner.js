/** The pieces the cottages are built of. Visible faces are the front (+z), the right (+x) and the top. */
import type { Kit, Point } from "../../kit.ts";
import { mix } from "../../themes.ts";

export const INK = "#2e241d";
export const WOOD = "#8a5a36";
export const DARK = "#453429";
export const STONE = "#b8b0a0";
export const THATCH = "#c9a050";
export const LEAF = "#6f8f3e";
export const PINE = "#4d7346";
export const CREAM = "#f2e6c8";
export const SHADOW = "#4a3550";

/** The same numbers every run. */
export const chance = (seed: number) => {
  const value = Math.sin(seed * 91.7) * 24634.63;
  return value - Math.floor(value);
};

export const darker = (colour: string, by = 0.3) => mix(colour, "#3a2430", by);
export const paler = (colour: string, by = 0.3) => mix(colour, "#fff6dc", by);

/** The soft shadow something casts to its back right, on the ground at `y`. */
export const shadow = (kit: Kit, x0: number, z0: number, x1: number, z1: number, y = 0.03) => {
  const lean = 0.9;
  kit.prism(
    SHADOW,
    [
      [x0 + 0.2, z1],
      [x0 + lean, z0 - 0.5],
      [x1 + 0.5, z0 - 0.5],
      [x1 + lean, z0 + 0.2],
      [x1 + lean, z1 - lean],
      [x1, z1 + 0.1],
    ],
    0,
    y,
    { surface: "glass", edges: false },
  );
};

/** A cobbled footing. */
export const footing = (kit: Kit, x0: number, z0: number, x1: number, z1: number, height = 0.5, colour = STONE) => {
  kit.box(colour, [x0, 0, z0], [x1, height, z1]);
  for (let x = x0 + 0.8, i = 0; x < x1 - 0.3; x += 0.9 + chance(i++) * 0.5)
    kit.line([
      [x, 0.05, z1 + 0.02],
      [x + 0.1, height - 0.05, z1 + 0.02],
    ]);
  for (let z = z0 + 0.8, i = 7; z < z1 - 0.3; z += 0.9 + chance(i++) * 0.5)
    kit.line([
      [x1 + 0.02, 0.05, z],
      [x1 + 0.02, height - 0.05, z + 0.1],
    ]);
};

/** A pane in a wooden frame with a cross, on the front face (`at` is z) or the right one (`at` is x). */
export const pane = (
  kit: Kit,
  face: "front" | "right",
  at: number,
  u: number,
  v: number,
  w: number,
  h: number,
  glow: string,
) => {
  const part = (
    colour: string,
    u0: number,
    v0: number,
    u1: number,
    v1: number,
    out: number,
    surface: "solid" | "glow" = "solid",
  ) => {
    if (face === "front") kit.box(colour, [u0, v0, at - 0.05], [u1, v1, at + out], { surface });
    else kit.box(colour, [at - 0.05, v0, u0], [at + out, v1, u1], { surface });
  };
  part(DARK, u - 0.15, v - 0.15, u + w + 0.15, v + h + 0.15, 0.06);
  part(glow, u, v, u + w, v + h, 0.12, "glow");
  part(DARK, u + w / 2 - 0.05, v, u + w / 2 + 0.05, v + h, 0.16);
  part(DARK, u, v + h / 2 - 0.05, u + w, v + h / 2 + 0.05, 0.16);
  part(CREAM, u - 0.2, v - 0.32, u + w + 0.2, v - 0.14, 0.3);
};

/** An arched plank door on the front face at `z`. */
export const door = (kit: Kit, x: number, z: number, y: number, w: number, h: number, colour = WOOD) => {
  const arch = (grow: number): [number, number][] => {
    const r = w / 2 + grow;
    const mid = x + w / 2;
    return [
      [mid - r, y],
      [mid + r, y],
      ...Array.from({ length: 9 }, (_, i): [number, number] => [
        mid + Math.cos((i * Math.PI) / 8) * r,
        y + h - w / 2 + Math.sin((i * Math.PI) / 8) * r,
      ]),
    ];
  };
  kit.slab(STONE, arch(0.22), z - 0.05, z + 0.08);
  kit.slab(colour, arch(0), z, z + 0.16);
  for (let u = x + 0.35; u < x + w - 0.1; u += 0.35)
    kit.line([
      [u, y + 0.05, z + 0.17],
      [u, y + h - 0.35, z + 0.17],
    ]);
  kit.sphere("#e8c050", [x + w - 0.25, y + h * 0.4, z + 0.2], 0.12);
};

/** A pitched roof over the walls `x0..x1, z0..z1`, its ridge running along `ridge`, with rows of tiles. */
export const gable = (
  kit: Kit,
  colour: string,
  [x0, z0, x1, z1]: readonly [number, number, number, number],
  base: number,
  rise: number,
  { ridge = "x" as "x" | "z", wall = CREAM, over = 0.35 } = {},
) => {
  const alongX = ridge === "x";
  const [a0, a1, b0, b1] = alongX ? [x0, x1, z0, z1] : [z0, z1, x0, x1];
  const mid = (b0 + b1) / 2;
  const at = (a: number, y: number, b: number): Point => (alongX ? [a, y, b] : [b, y, a]);
  const axis = alongX ? "x" : "z";
  const triangle = (lo: number, hi: number, top: number): [number, number][] => [
    [lo, base],
    [hi, base],
    [mid, top],
  ];
  // The wall under the roof, then the two slopes as thick boards.
  kit.slab(wall, triangle(b0, b1, base + rise - 0.1), a0, a1, { axis });
  for (const [eave, way] of [
    [b0 - over, -1],
    [b1 + over, 1],
  ] as const) {
    const low = base - (rise * over) / ((b1 - b0) / 2);
    kit.slab(
      colour,
      [
        [eave, low],
        [mid, base + rise],
        [mid, base + rise + 0.35],
        [eave, low + 0.35],
      ],
      a0 - over,
      a1 + over,
      { axis },
    );
    const rows = Math.max(2, Math.round(Math.hypot(rise, mid - eave) / 0.75));
    for (let i = 1; i < rows; i++) {
      const t = i / rows;
      const [y, b] = [low + 0.37 + (base + rise - low) * t, eave + (mid - eave) * t + way * 0.02];
      kit.line([at(a0 - over, y, b), at(a1 + over, y, b)]);
      const [y2, b2] = [y + (base + rise - low) / rows, b + (mid - eave) / rows];
      for (let a = a0 + (i % 2) * 0.45; a < a1 + over - 0.2; a += 0.9) kit.line([at(a, y, b), at(a, y2, b2)]);
    }
  }
  kit.tube(
    darker(colour),
    [at(a0 - over - 0.1, base + rise + 0.33, mid), at(a1 + over + 0.1, base + rise + 0.33, mid)],
    0.16,
  );
};

export const chimney = (kit: Kit, x: number, z: number, from: number, to: number) => {
  kit.box("#b5654a", [x, from, z], [x + 0.7, to, z + 0.7]);
  kit.box(STONE, [x - 0.1, to, z - 0.1], [x + 0.8, to + 0.25, z + 0.8]);
  for (let y = from + 0.35; y < to; y += 0.35)
    kit.line([
      [x, y, z + 0.72],
      [x + 0.7, y, z + 0.72],
      [x + 0.72, y, z],
    ]);
};

/** A puff of smoke drifting up from a chimney's pot at `y`. */
export const smoke = (kit: Kit, x: number, y: number, z: number) =>
  kit.animate(
    "slide",
    [x, y, z],
    (puff) => {
      puff.sphere("#fbf7ea", [x, y + 0.45, z], 0.34, { detail: 1, edges: false });
      puff.sphere("#fbf7ea", [x + 0.3, y + 1, z], 0.22, { detail: 1, edges: false });
    },
    { period: 4, by: [0.5, 1, 0] },
  );

export const bush = (kit: Kit, x: number, y: number, z: number, r: number, colour = LEAF) => {
  for (const [dx, dy, dz, s] of [
    [0, 0.7, 0, 1],
    [-0.7, 0.45, 0.3, 0.7],
    [0.65, 0.4, 0.35, 0.65],
    [0.3, 0.5, -0.6, 0.7],
  ] as const) {
    kit.sphere(s < 1 ? darker(colour, 0.12) : colour, [x + dx * r, y + dy * r, z + dz * r], r * s, {
      edges: false,
      detail: 1,
    });
  }
};

export const pine = (kit: Kit, x: number, y: number, z: number, height: number, colour = PINE, cap?: string) => {
  kit.cylinder(WOOD, [x, y + height * 0.12, z], height * 0.07, height * 0.24, { sides: 6 });
  for (let i = 0; i < 3; i++) {
    const r = height * (0.3 - i * 0.065);
    const at = y + height * (0.37 + i * 0.22);
    kit.cylinder(colour, [x, at, z], r, height * 0.34, { sides: 9, top: 0 });
    if (cap) kit.cylinder(cap, [x, at + height * 0.075, z], r * 0.6, height * 0.2, { sides: 9, top: 0, edges: false });
  }
};

export const rock = (kit: Kit, x: number, y: number, z: number, r: number, colour = STONE) => {
  kit.sphere(colour, [x, y + r * 0.45, z], r, { detail: 1, scale: [1.2, 0.75, 1], edges: false });
  kit.sphere(paler(colour, 0.15), [x + r * 1.1, y + r * 0.25, z + r * 0.4], r * 0.55, {
    detail: 1,
    scale: [1, 0.8, 1],
    edges: false,
  });
  // A crack or two.
  kit.line([
    [x - r * 0.5, y + r * 1.05, z + r * 0.45],
    [x, y + r * 0.7, z + r * 1.02],
    [x + r * 0.1, y + r * 0.2, z + r * 0.98],
  ]);
};
