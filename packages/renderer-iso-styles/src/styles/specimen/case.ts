/** What every specimen shares: the shaded plinth with its hexagon, the glass case and the shadow. */
import { BoxGeometry } from "three";
import type { Kit, Point } from "../../kit.ts";
import type { Model } from "../../style.ts";
import { mix } from "../../themes.ts";

export const LEAD = "#38332f";
export const PAPER = "#f6f4ee";

/** The same numbers every run. 0 to 1. */
export const chance = (seed: number) => {
  const value = Math.sin(seed * 91.7 + 4.1) * 24634.6345;
  return value - Math.floor(value);
};

/** Pencil dots and ticks over a flat rectangle at height `y`. */
export const stipple = (kit: Kit, x0: number, z0: number, x1: number, z1: number, y: number, count: number) => {
  for (let i = 0; i < count; i++) {
    const x = x0 + chance(i + x1 * 7) * (x1 - x0 - 0.2);
    const z = z0 + 0.05 + chance(i * 3 + z1) * (z1 - z0 - 0.1);
    kit.line([
      [x, y, z],
      [x + 0.08 + chance(i * 5) * 0.14, y, z - 0.05],
    ]);
  }
};

export const loop = (kit: Kit, x0: number, z0: number, x1: number, z1: number, y: number) =>
  kit.line([
    [x0, y, z0],
    [x1, y, z0],
    [x1, y, z1],
    [x0, y, z1],
    [x0, y, z0],
  ]);

/** Pencil strokes on the ground to the left of something. */
export const shade = (kit: Kit, x: number, z0: number, z1: number, reach = 0.85) => {
  kit.prism(
    "#8d857b",
    [
      [x, z0 + 0.3],
      [x, z1],
      [x - reach, z1 - 0.5],
      [x - reach, z0],
    ],
    0,
    0.02,
    { surface: "glass", edges: false },
  );
  for (let z = z0 + 0.5; z < z1; z += 0.28) {
    const far = reach * (0.7 + chance(z + x) * 0.3);
    kit.line([
      [x, 0.03, z],
      [x - far, 0.03, z - far * 0.6],
    ]);
  }
};

/** The white hexagon on a front face at `z`. */
export const hexagon = (kit: Kit, x: number, y: number, z: number, radius: number) =>
  kit.cylinder("#ffffff", [x, y, z], radius, 0.08, { axis: "z", sides: 6, surface: "glow" });

/** The room inside a case, and the pencils to draw its miniature with. */
export interface Room {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
  /** The floor and the ceiling. */
  readonly y: number;
  readonly top: number;
  readonly cx: number;
  readonly cz: number;
  /** The case's tint laid on in three weights of graphite. */
  readonly pale: string;
  readonly mid: string;
  readonly dark: string;
  /** The text's `accent` and `light` colours. */
  readonly accent: string;
  readonly light: string;
}

/**
 * A case's glass that hardly shows in front of what is in it. The wash is thinnest on what faces up
 * and on what is seen from inside, so every side is said to face up, and the box is inside out.
 */
const clearGlass = (min: Point, max: Point) => {
  const [width, height, depth] = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
  const box = new BoxGeometry(width, height, depth);
  box.translate(min[0] + width / 2, min[1] + height / 2, min[2] + depth / 2);
  const faces = box.index!;
  for (let i = 0; i < faces.count; i += 3) {
    const second = faces.getX(i + 1);
    faces.setX(i + 1, faces.getX(i + 2));
    faces.setX(i + 2, second);
  }
  const normals = box.attributes.normal!;
  for (let i = 0; i < normals.count; i++) normals.setXYZ(i, 0, 1, 0);
  return box;
};

/** `clear` is for what must be seen as it is, rather than as a specimen. */
export const specimen =
  (draw: (kit: Kit, room: Room) => void, { clear = false } = {}): Model =>
  (kit, { body, accent, light }, _theme, { width, depth, height }) => {
    const [x0, x1, z0, z1] = [0.25, width - 0.25, 0.25, depth - 0.25];
    const base = 1.7;
    shade(kit, x0, z0, z1);
    const stone = mix(body!, "#403c39", 0.85);
    kit.box(stone, [x0, 0, z0], [x1, base, z1], { bevel: 0 });
    kit.box(mix(body!, PAPER, 0.6), [x0, base, z0], [x1, base + 0.18, z1]);
    hexagon(kit, x0 + (x1 - x0) * 0.76, base * 0.52, z1 + 0.03, Math.min(0.48, (x1 - x0) * 0.12));

    const mid = mix(body!, "#918b82", 0.62);
    // The bed the specimen rests on.
    const inset = 0.3;
    const floor = base + 0.4;
    kit.box(mid, [x0 + inset, base + 0.18, z0 + inset], [x1 - inset, floor, z1 - inset]);
    stipple(kit, x0 + inset, z0 + inset, x1 - inset, z1 - inset, floor + 0.01, Math.round((x1 - x0) * (z1 - z0) * 0.7));

    draw(kit, {
      x0: x0 + 0.55,
      x1: x1 - 0.55,
      z0: z0 + 0.45,
      z1: z1 - 0.45,
      y: floor,
      top: height - 0.45,
      cx: width / 2,
      cz: depth / 2,
      pale: mix(body!, PAPER, 0.8),
      mid,
      dark: mix(body!, LEAD, 0.8),
      accent: mix(accent!, body!, 0.2),
      light: light!,
    });

    const low: Point = [x0, base + 0.18, z0];
    const high: Point = [x1, height, z1];
    if (clear) kit.mesh(body!, clearGlass(low, high), { surface: "glass" });
    else kit.box(body!, low, high, { surface: "glass", bevel: 0 });
    // The thickness of the glass.
    loop(kit, x0 + 0.18, z0 + 0.18, x1 - 0.18, z1 - 0.18, height);
    kit.line([
      [x1 - 0.18, base + 0.2, z1 - 0.18],
      [x1 - 0.18, height, z1 - 0.18],
    ]);
  };
