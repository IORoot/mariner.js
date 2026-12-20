/** What this style's gadgets are made of: rounded casings and the hardware screwed onto them. */
import { ShapeGeometry, Shape, Vector2 } from "three";
import type { Kit, Point } from "../../kit.ts";
import { mix } from "../../themes.ts";

export const INK = "#27232d";
export const NAVY = "#3b4157";
export const SLATE = "#a3aeb2";
export const STEEL = "#6d777e";
export const OLIVE = "#aaae7e";
export const TYRE = "#4d6f74";
export const ORANGE = "#ee7a2d";
export const YELLOW = "#f7ca52";
export const CREAM = "#f4eed8";
const SHADOW = "#77699c";

export const dark = (colour: string) => mix(colour, "#3b3550", 0.28);
export const pale = (colour: string) => mix(colour, "#ffffff", 0.3);

/** A face of a casing: `u` runs along it, `v` up it (towards the front, on a top), `out` off it. */
export interface Face {
  readonly axis: "x" | "y" | "z";
  at(u: number, v: number, out?: number): Point;
}
export const front = (z: number): Face => ({ axis: "z", at: (u, v, out = 0) => [u, v, z + out] });
/** `u` runs from the front towards the back, so that lettering reads. */
export const side = (x: number): Face => ({ axis: "x", at: (u, v, out = 0) => [x + out, v, -u] });
export const top = (y: number): Face => ({ axis: "y", at: (u, v, out = 0) => [u, y + out, v] });

export const stroke = (kit: Kit, face: Face, points: readonly (readonly [number, number])[], out = 0.05) =>
  kit.line(points.map(([u, v]) => face.at(u, v, out)));

/** A casing with round corners and its edges inked. */
export const casing = (kit: Kit, colour: string, min: Point, max: Point, radius = 0.45) => {
  const r = Math.min(radius, (max[0] - min[0]) / 2.2, (max[1] - min[1]) / 2.2, (max[2] - min[2]) / 2.2);
  kit.box(colour, min, max, { bevel: r, edges: false });
  // The lines run along the middle of each rounded edge, round the corners with it.
  const core = [
    [max[0] - r, max[2] - r],
    [min[0] + r, max[2] - r],
    [min[0] + r, min[2] + r],
    [max[0] - r, min[2] + r],
  ] as const;
  const out = (r * 1.02) / Math.SQRT2;
  for (const [y, way] of [
    [min[1] + r, -1],
    [max[1] - r, 1],
  ] as const) {
    const loop = core.flatMap(([x, z], quarter) =>
      [0, 1, 2, 3, 4].map((step): Point => {
        const angle = ((quarter + step / 4) * Math.PI) / 2;
        return [x + Math.cos(angle) * out, y + way * out, z + Math.sin(angle) * out];
      }),
    );
    kit.line([...loop, loop[0]!]);
  }
  core.forEach(([x, z], quarter) => {
    const angle = ((quarter + 0.5) * Math.PI) / 2;
    const [px, pz] = [x + Math.cos(angle) * r * 1.02, z + Math.sin(angle) * r * 1.02];
    kit.line([
      [px, min[1] + r, pz],
      [px, max[1] - r, pz],
    ]);
  });
};

/** A thin plate screwed onto a face. */
export const plate = (
  kit: Kit,
  colour: string,
  face: Face,
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  out = 0.1,
) => {
  const [a, b] = [face.at(u0, v0, -0.05), face.at(u1, v1, out)];
  const min = a.map((value, i) => Math.min(value, b[i]!)) as unknown as Point;
  const max = a.map((value, i) => Math.max(value, b[i]!)) as unknown as Point;
  kit.box(colour, min, max, { bevel: 0 });
};

export const disc = (kit: Kit, colour: string, face: Face, u: number, v: number, radius: number, out = 0.12) =>
  kit.cylinder(colour, face.at(u, v, out / 2), radius, out, { axis: face.axis, sides: 18 });

/** A screw near each corner of a rectangle. */
export const screws = (kit: Kit, face: Face, u0: number, v0: number, u1: number, v1: number, inset = 0.45) => {
  for (const u of [u0 + inset, u1 - inset])
    for (const v of [v0 + inset, v1 - inset]) disc(kit, CREAM, face, u, v, 0.14, 0.08);
};

/** Upright slots. */
export const vents = (kit: Kit, face: Face, u: number, v0: number, v1: number, count: number) => {
  for (let i = 0; i < count; i++) plate(kit, NAVY, face, u + i * 0.45, v0, u + i * 0.45 + 0.2, v1, 0.07);
};

/** A round headlight, glinting. */
export const lamp = (kit: Kit, face: Face, u: number, v: number, radius: number, glow = YELLOW) => {
  disc(kit, CREAM, face, u, v, radius, 0.3);
  kit.cylinder(glow, face.at(u, v, 0.34), radius * 0.66, 0.1, { axis: face.axis, sides: 18, surface: "glow" });
  kit.cylinder("#ffffff", face.at(u - radius * 0.2, v + radius * 0.2, 0.41), radius * 0.2, 0.05, {
    axis: face.axis,
    sides: 8,
    surface: "glow",
    edges: false,
  });
};

/** Strokes for hand lettering, on a grid 2 wide and 4 high. */
const LETTERS: Readonly<Record<string, string>> = {
  "0": "0040 2040 0424 0004 2024 0024",
  "1": "0314 1410 0020",
  "2": "0424 2422 2202 0200 0020",
  "3": "0424 2420 2000 0222",
  "4": "0402 0222 2420",
  "5": "2404 0402 0222 2220 2000",
  "6": "2404 0400 0020 2022 2202",
  "7": "0424 2410",
  "8": "0004 0424 2420 2000 0222",
  "9": "2202 0204 0424 2420",
  A: "0003 0314 1423 2320 0222",
  B: "0004 0414 1423 2312 0212 1221 2110 1000",
  C: "2404 0400 0020",
  D: "0004 0414 1422 2210 1000",
  E: "2404 0400 0020 0212",
  F: "2404 0400 0212",
  G: "2404 0400 0020 2022 2212",
  H: "0400 2420 0222",
  K: "0400 2402 0220",
  L: "0400 0020",
  M: "0004 0412 1224 2420",
  N: "0004 0420 2024",
  P: "0004 0424 2422 2202",
  Q: "0004 0424 2420 2000 1120",
  R: "0004 0424 2422 2202 0220",
  S: "2404 0402 0222 2220 2000",
  T: "0424 1410",
  U: "0400 0020 2024",
  W: "0400 0012 1220 2024",
  I: "0424 1410 0020",
  J: "2421 2110 1001",
  O: "0004 0424 2420 2000",
  V: "0410 1024",
  X: "0420 0024",
  Y: "0412 2412 1210",
  Z: "0424 2400 0020",
  "-": "0222",
  "%": "0024 0304 2120",
};

/** A hand-lettered code, `size` high, from its bottom left. */
export const code = (kit: Kit, face: Face, text: string, u: number, v: number, size = 0.8, out = 0.14) => {
  const unit = size / 4;
  [...text].forEach((letter, i) => {
    for (const s of LETTERS[letter]?.split(" ") ?? []) {
      const [a, b, c, d] = [...s].map(Number) as [number, number, number, number];
      const x = u + i * unit * 3.1;
      stroke(
        kit,
        face,
        [
          [x + a * unit, v + b * unit],
          [x + c * unit, v + d * unit],
        ],
        out,
      );
    }
  });
};

/** A little orange screen in a dark bezel. */
export const screen = (kit: Kit, face: Face, u0: number, v0: number, u1: number, v1: number, colour = ORANGE) => {
  plate(kit, NAVY, face, u0, v0, u1, v1, 0.14);
  plate(kit, colour, face, u0 + 0.22, v0 + 0.22, u1 - 0.22, v1 - 0.22, 0.2);
};

/** A battery gauge: a cell outline with `bars` filled. */
export const gauge = (kit: Kit, face: Face, u: number, v: number, width: number, height: number, out = 0.24) => {
  const charge = (part: Kit, i: number) => {
    const x = u + 0.12 + (i * (width - 0.12)) / 4;
    plate(part, NAVY, face, x, v + 0.12, x + (width - 0.12) / 4 - 0.12, v + height - 0.12, out);
  };
  stroke(
    kit,
    face,
    [
      [u, v],
      [u + width, v],
      [u + width, v + height],
      [u, v + height],
      [u, v],
    ],
    out,
  );
  for (let i = 0; i < 3; i++) charge(kit, i);
  // The last cell, still charging.
  kit.animate("blink", face.at(u, v), (last) => charge(last, 3), { period: 1.5 });
};

/** A stubby wheel on an axle along z. */
export const wheel = (kit: Kit, [x, y, z]: Point, radius: number, width: number, rolls = false) => {
  kit.cylinder(TYRE, [x, y, z], radius, width, { axis: "z", sides: 22 });
  const hub = (part: Kit) => {
    part.cylinder(OLIVE, [x, y, z + width / 2 + 0.03], radius * 0.62, 0.1, { axis: "z", sides: 16 });
    part.cylinder(NAVY, [x, y, z + width / 2 + 0.1], radius * 0.24, 0.1, { axis: "z", sides: 8 });
    // A spoke, to show it turning.
    if (rolls)
      part.box(
        NAVY,
        [x - radius * 0.56, y - radius * 0.11, z + width / 2],
        [x + radius * 0.56, y + radius * 0.11, z + width / 2 + 0.12],
        { bevel: 0, edges: false },
      );
  };
  if (rolls) kit.animate("roll", [x, y, z], hub, { period: 2 });
  else hub(kit);
};

/** A short jointed stick with a red-orange grip. */
export const stick = (kit: Kit, x: number, y: number, z: number, height: number, colour = ORANGE) => {
  kit.cylinder(NAVY, [x, y + 0.15, z], 0.45, 0.3, { sides: 10 });
  kit.tube(
    STEEL,
    [
      [x, y, z],
      [x, y + height * 0.55, z],
      [x + 0.25, y + height, z],
    ],
    0.18,
  );
  kit.sphere(colour, [x + 0.25, y + height, z], 0.38);
};

/** The flat lilac shadow of a base, thrown to the left as seen. */
export const shadow = (kit: Kit, x0: number, z0: number, x1: number, z1: number, reach = 1.3) => {
  // Kept close to the footprint, which starts at x = 0.
  const [dx, dz] = [-Math.min(reach, x0 + 0.9), reach * 0.45];
  const outline = [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x1 + dx, z1 + dz],
    [x0 + dx, z1 + dz],
    [x0 + dx, z0 + dz],
  ];
  const flat = new ShapeGeometry(new Shape(outline.map(([x, z]) => new Vector2(x, -z!))));
  kit.mesh(SHADOW, flat.rotateX(-Math.PI / 2).translate(0, 0.03, 0), { surface: "glass", edges: false });
};
