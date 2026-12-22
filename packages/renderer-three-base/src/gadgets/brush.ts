/**
 * What the later objects are drawn with, once for every modelled renderer: each
 * renderer implements `Brush` with its own kit and materials. Units are those of
 * `Gadget.size`; x is right, y up and z towards the front.
 */
import { getSkin } from "@mariner/core";

export type Point = readonly [number, number, number];
export type Axis = "x" | "y" | "z";
/** `sweep` turns to and fro; `slide` travels `by` over and over; the rest are as they sound. */
export type Motion = "spin" | "roll" | "bob" | "slide" | "throb" | "blink" | "sweep";

export interface Brush {
  box(colour: string, min: Point, max: Point, options?: { bevel?: number; glow?: boolean }): void;
  /** Centred on `centre`, about `axis`. A negative `tilt` leans what faces the front upwards. */
  cylinder(
    colour: string,
    centre: Point,
    radius: number,
    length: number,
    options?: { axis?: Axis; glow?: boolean; tilt?: number },
  ): void;
  ball(colour: string, centre: Point, radius: number, options?: { glow?: boolean }): void;
  ring(
    colour: string,
    centre: Point,
    radius: number,
    thickness: number,
    options?: { axis?: Axis; glow?: boolean },
  ): void;
  /** A straight member from one point to another, at any angle. */
  beam(colour: string, from: Point, to: Point, thickness: number): void;
  /** An outline pushed from `from` to `to`: `[x, z]` points about y, `[z, y]` about x, `[x, y]` about z. It may have notches. */
  slab(colour: string, outline: readonly (readonly [number, number])[], from: number, to: number, axis: Axis): void;
  /** A lit display facing the front, its picture moving. */
  screen(colour: string, centre: Point, width: number, height: number): void;
  /** What `draw` adds moves as one, about `pivot`. */
  move(motion: Motion, pivot: Point, draw: (brush: Brush) => void, options?: { period?: number; by?: Point }): void;
}

export interface Paint {
  /** The type's colour roles. */
  readonly body: string;
  readonly accent: string;
  readonly light: string;
  /** Recesses and rubber; bright trim. */
  readonly dark: string;
  readonly metal: string;
  /** Lamps, leads and labels. */
  readonly red: string;
  readonly amber: string;
  readonly blue: string;
  readonly green: string;
  readonly white: string;
}

export interface Gadget {
  /** `[width, height, depth]` of the drawing. */
  readonly size: Point;
  draw(brush: Brush, paint: Paint): void;
}

/**
 * The skins every modelled renderer shares: a Pack gives a type's `Gadget` under
 * this name, and each draws it unless it has a model of its own for the type.
 */
export const SHARED_DRAWINGS = "shared-drawing";

/** The type's drawing for every modelled renderer, if its Pack gave one. */
export const sharedDrawing = (type: string): Gadget | undefined => getSkin(SHARED_DRAWINGS, type) as Gadget | undefined;

/** The outline of a rectangle with round corners, for `slab`: in whichever two directions its axis takes. */
export const rounded = (
  [u0, v0]: readonly [number, number],
  [u1, v1]: readonly [number, number],
  radius: number,
  steps = 6,
): [number, number][] =>
  [
    [u1 - radius, v1 - radius],
    [u0 + radius, v1 - radius],
    [u0 + radius, v0 + radius],
    [u1 - radius, v0 + radius],
  ].flatMap(([u, v], quarter) =>
    Array.from({ length: steps + 1 }, (_, i): [number, number] => {
      const angle = ((quarter + i / steps) * Math.PI) / 2;
      return [u! + Math.cos(angle) * radius, v! + Math.sin(angle) * radius];
    }),
  );

/** A lamp that blinks: a glowing box between two corners. */
export const lamp = (brush: Brush, colour: string, min: Point, max: Point, period = 1.6) => {
  const middle: Point = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
  brush.move("blink", middle, (part) => part.box(colour, min, max, { glow: true, bevel: 0 }), { period });
};

/** Rubber feet under the corners of a case from `(x0, z0)` to `(x1, z1)`. */
export const feet = (brush: Brush, colour: string, x0: number, z0: number, x1: number, z1: number, height = 0.4) => {
  for (const x of [x0, x1 - 0.8])
    for (const z of [z0, z1 - 0.8]) brush.box(colour, [x, 0, z], [x + 0.8, height, z + 0.8], { bevel: 0.1 });
};

/** `count` slots cut in a face, `step` apart along `along`. */
export const vents = (
  brush: Brush,
  colour: string,
  min: Point,
  max: Point,
  count: number,
  step: number,
  along: Axis = "x",
) => {
  const at = { x: 0, y: 1, z: 2 }[along];
  for (let i = 0; i < count; i++) {
    const shift = (point: Point) =>
      point.map((value, axis) => (axis === at ? value + i * step : value)) as unknown as Point;
    brush.box(colour, shift(min), shift(max), { bevel: 0 });
  }
};
