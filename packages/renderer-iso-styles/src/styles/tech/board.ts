/** A platform as a circuit board: a pale slab with traces, vias and pads printed on it. */
import { Matrix4 } from "three";
import type { Kit } from "../../kit.ts";
import { mix } from "../../mix.ts";
import { type Flat, flat, slab } from "./parts.ts";

const COPPER = "#56527f";
/** The same numbers every time for the same board, so that the print stays put. */
const chance = (seed: number) => {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
};

export const board = (kit: Kit, width: number, depth: number, height: number, colour: string) => {
  const face = mix(colour, "#e9e7ee", 0.6);
  const trace = mix(face, COPPER, 0.55);
  const top = height - 0.07;
  slab(kit, face, [0, 0, 0], [width, top, depth], { r: 1.8, b: 0.45 });
  if (width < 6 || depth < 6) return;

  const print = (draw: Flat) => {
    const next = chance(Math.round(width * 131 + depth * 17 + 7));
    // A printed border, broken at the corners.
    for (const v of [0.7, depth - 0.7]) draw.rect(trace, 2.4, -v - 0.07, width - 2.4, -v + 0.07, 0);
    for (const u of [0.7, width - 0.7]) draw.rect(trace, u - 0.07, -(depth - 2.4), u + 0.07, -2.4, 0);
    for (const [u, v] of [
      [1.2, 1.2],
      [width - 1.2, 1.2],
      [1.2, depth - 1.2],
      [width - 1.2, depth - 1.2],
    ] as const) {
      draw.ring(trace, u, -v, 0.28, 0.48, 1);
    }
    // Bundles of traces that run in from each side, turn 45 degrees and end in vias.
    for (let side = 0; side < 4; side++) {
      const along = side < 2 ? width : depth;
      const across = side < 2 ? depth : width;
      const count = Math.max(1, Math.round(along / 16));
      for (let i = 0; i < count; i++) {
        const lines = 2 + Math.floor(next() * 3);
        const at = 3 + ((i + 0.15 + next() * 0.6) / count) * Math.max(0, along - 8);
        const reach = Math.min(across * 0.3, 2.5 + next() * 5);
        const jog = (next() < 0.5 ? -1 : 1) * Math.min(reach * 0.5, 1 + next() * 2);
        /** `a` along the side, `b` in from it. */
        const point = (a: number, b: number): [number, number] => {
          const [u, z] = side === 0 ? [a, b] : side === 1 ? [a, depth - b] : side === 2 ? [b, a] : [width - b, a];
          return [Math.min(width - 0.9, Math.max(0.9, u)), -Math.min(depth - 0.9, Math.max(0.9, z))];
        };
        for (let k = 0; k < lines; k++) {
          const a = at + k * 0.55;
          const bend = reach * 0.4 + (jog > 0 ? lines - k : k) * 0.3;
          const end = reach + Math.abs(jog) + (k % 2) * 0.9;
          draw.path(
            trace,
            [point(a, 0.7), point(a, bend), point(a + jog, bend + Math.abs(jog)), point(a + jog, end)],
            0.17,
            0,
          );
          const [u, v] = point(a + jog, end + 0.22);
          draw.ring(trace, u, v, 0.11, 0.25, 1);
        }
        // A row of solder pads where they leave the board.
        for (let k = 0; k < lines + 1; k++) {
          const [u, v] = point(at + k * 0.55 - 0.27, 1.3);
          if (i % 2 === 0) draw.rect(mix(face, COPPER, 0.25), u - 0.12, v - 0.12, u + 0.12, v + 0.12, 0);
        }
      }
    }
  };
  flat(kit, new Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, top, 0), print, "solid");
};
