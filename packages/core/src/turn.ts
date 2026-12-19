/** Quarter turns of footprints on the ground plane, clockwise from above. */
import type { Offset } from "./syntax.ts";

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
