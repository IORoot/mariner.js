/** What this style's plant is made of: hazard stripes, trusses, rollers, crates and pipes. */
import type { Kit, Point } from "../../kit.ts";
import { mix } from "../../mix.ts";

export type Spot = readonly [number, number];

/** A dark base plate from the ground up to `top`. */
export const plinth = (kit: Kit, dark: string, x0: number, z0: number, x1: number, z1: number, top = 0.6) => {
  kit.box(dark, [x0, 0, z0], [x1, top, z1]);
};

/** Diagonal stripes on a face that looks to the front, standing at `z`. */
export const stripes = (
  kit: Kit,
  dark: string,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  z: number,
  wide = 0.7,
) => {
  const lean = y1 - y0;
  for (let x = x0; x + wide + lean <= x1 + 0.01; x += wide * 2) {
    kit.slab(
      dark,
      [
        [x, y0],
        [x + wide, y0],
        [x + wide + lean, y1],
        [x + lean, y1],
      ],
      z - 0.02,
      z + 0.08,
    );
  }
};

/** A rod or pipe from one point to another. */
export const rod = (kit: Kit, colour: string, from: Point, to: Point, radius = 0.18) =>
  kit.tube(colour, [from, to], radius);

/** A braced steel stand: four legs with crosses between them. */
export const truss = (
  kit: Kit,
  colour: string,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  y0: number,
  y1: number,
  bays = 1,
  radius = 0.22,
) => {
  const corners: Spot[] = [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x0, z1],
  ];
  const tall = (y1 - y0) / bays;
  corners.forEach(([x, z], i) => {
    rod(kit, colour, [x, y0, z], [x, y1, z], radius);
    const [u, w] = corners[(i + 1) % 4]!;
    for (let bay = 0; bay < bays; bay++) {
      const low = y0 + bay * tall;
      rod(kit, colour, [x, low, z], [u, low + tall, w], radius * 0.6);
      rod(kit, colour, [u, low, w], [x, low + tall, z], radius * 0.6);
      rod(kit, colour, [x, low + tall, z], [u, low + tall, w], radius * 0.7);
    }
  });
};

/** A ladder standing against a face that looks to the front. */
export const ladder = (kit: Kit, colour: string, x: number, z: number, y0: number, y1: number, wide = 1.2) => {
  for (const side of [x, x + wide]) rod(kit, colour, [side, y0, z], [side, y1, z], 0.12);
  for (let y = y0 + 0.5; y < y1; y += 0.7) rod(kit, colour, [x, y, z], [x + wide, y, z], 0.09);
};

/** A handrail: posts at `points` with a bar over them and another half way. */
export const rail = (kit: Kit, colour: string, points: readonly Spot[], y: number, tall = 1.3) => {
  points.forEach(([x, z], i) => {
    rod(kit, colour, [x, y, z], [x, y + tall, z], 0.11);
    const next = points[i + 1];
    if (!next) return;
    for (const up of [tall, tall / 2]) rod(kit, colour, [x, y + up, z], [next[0], y + up, next[1]], 0.09);
  });
};

/** A packed carton: dark, with a strap and a label in `mark`. */
export const crate = (kit: Kit, dark: string, mark: string, [x, y, z]: Point, w: number, h: number, d: number) => {
  kit.box(dark, [x, y, z], [x + w, y + h, z + d]);
  kit.box(mark, [x + w * 0.42, y + h - 0.05, z - 0.03], [x + w * 0.58, y + h + 0.04, z + d + 0.03], { bevel: 0 });
  kit.box(mark, [x + w * 0.25, y + h * 0.3, z + d - 0.05], [x + w * 0.75, y + h * 0.62, z + d + 0.05], { bevel: 0 });
};

/** A roller conveyor running along x, its top at `y`. */
export const belt = (
  kit: Kit,
  dark: string,
  body: string,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  y: number,
) => {
  kit.box(dark, [x0, y - 0.55, z0], [x1, y - 0.1, z1]);
  for (const z of [z0, z1 - 0.25]) kit.box(dark, [x0, y - 0.3, z], [x1, y + 0.18, z + 0.25]);
  const roller = mix(dark, body, 0.3);
  for (let x = x0 + 0.45; x < x1 - 0.2; x += 0.75)
    kit.cylinder(roller, [x, y - 0.15, (z0 + z1) / 2], 0.2, z1 - z0 - 0.5, { axis: "z", sides: 8 });
  if (y < 1) return;
  for (const x of [x0 + 0.4, (x0 + x1) / 2, x1 - 0.4]) {
    for (const z of [z0 + 0.25, z1 - 0.25]) kit.box(body, [x - 0.2, 0, z - 0.2], [x + 0.2, y - 0.5, z + 0.2]);
  }
};

/** A round lamp on a short stalk. */
export const beacon = (kit: Kit, dark: string, light: string, [x, y, z]: Point, radius = 0.45) => {
  kit.cylinder(dark, [x, y + 0.15, z], radius * 1.1, 0.3, { sides: 12 });
  kit.sphere(light, [x, y + 0.3, z], radius, { surface: "glow" });
};
