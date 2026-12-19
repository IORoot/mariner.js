/** Quarter turns of footprints on the ground plane, clockwise from above. */
import type { Offset, Sides } from "./syntax.ts";

export interface Footprint {
  readonly width: number;
  readonly depth: number;
}

export interface Rect extends Offset, Footprint {}

export const turnsOf = ({ rotate = 0 }: { readonly rotate?: number }): number => rotate / 90;

export const turnSize = <S extends Footprint>(size: S, turns: number): S =>
  turns % 2 ? { ...size, width: size.depth, depth: size.width } : size;

/** Where a rectangle inside `frame` ends up when the frame turns, from the turned frame's corner. */
export const turnRect = (rect: Rect, frame: Footprint, turns: number): Rect => {
  let [next, within] = [rect, frame];
  for (let i = turns & 3; i > 0; i--) {
    next = { x: within.depth - next.y - next.depth, y: next.x, width: next.depth, depth: next.width };
    within = turnSize(within, 1);
  }
  return next;
};

export const turnDelta = ({ x, y }: Offset, turns: number): Offset => {
  let next = { x, y };
  for (let i = turns & 3; i > 0; i--) next = { x: 0 - next.y, y: next.x };
  return next;
};

export const NO_GROWTH: Sides = [0, 0, 0, 0];

/** Which side each amount is on once turned: left goes to top, and so on round. */
export const turnSides = (sides: Sides, turns: number): Sides =>
  [0, 1, 2, 3].map((side) => sides[(side - turns + 8) % 4]!) as unknown as Sides;

/** The most `grow` can pull a side in: 3 of the 4 units round the contents, so that 1 is left. */
export const MOST_SHRINK = 3;
