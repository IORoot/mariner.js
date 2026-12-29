/** Slides nodes from where they were to where a new Map puts them. */
import type { Position } from "@mariner/core";
import { Vector3 } from "three";

export const MOVE_MS = 250;

/** `requestAnimationFrame`, replaceable in tests. */
export interface Frames {
  request(frame: (time: number) => void): number;
  cancel(handle: number): void;
}

export const BROWSER: Frames = {
  request: (frame) => requestAnimationFrame(frame),
  cancel: (handle) => cancelAnimationFrame(handle),
};

interface Move {
  /** Scene vectors that follow one node, with where each ends up. */
  readonly points: readonly (readonly [Vector3, Vector3])[];
  /** From the node's new place back to where it was showing. */
  readonly offset: Vector3;
}

export const createMotion = (redraw: () => void, frames: Frames = BROWSER) => {
  let moves = new Map<string, Move>();
  /** How much of each offset is still to go: 1 down to 0. */
  let left = 0;
  let pending: number | undefined;

  const apply = () => {
    for (const { points, offset } of moves.values()) {
      for (const [point, end] of points) point.copy(end).addScaledVector(offset, left);
    }
  };

  const stop = () => {
    if (pending !== undefined) frames.cancel(pending);
    pending = undefined;
  };

  return {
    /**
     * `from` and `to` are node positions in Map coordinates; `points` are the
     * scene vectors (already at `to`) that move with each node. Sets them back
     * to the start, so draw afterwards.
     */
    start(
      from: ReadonlyMap<string, Position>,
      to: ReadonlyMap<string, Position>,
      points: ReadonlyMap<string, readonly Vector3[]>,
    ) {
      stop();
      const next = new Map<string, Move>();
      for (const [id, end] of to) {
        const start = from.get(id);
        if (!start) continue;
        // Map x, y, z are three x, z, y.
        const offset = new Vector3(start.x - end.x, start.z - end.z, start.y - end.y);
        const unfinished = moves.get(id);
        if (unfinished) offset.addScaledVector(unfinished.offset, left);
        if (offset.lengthSq() === 0) continue;
        next.set(id, { offset, points: (points.get(id) ?? []).map((point) => [point, point.clone()]) });
      }
      moves = next;
      if (moves.size === 0) return;
      left = 1;
      apply();

      const began = performance.now();
      const step = (time: number) => {
        const progress = Math.min(1, Math.max(0, (time - began) / MOVE_MS));
        // Smoothstep: eases away and into place.
        left = 1 - progress * progress * (3 - 2 * progress);
        apply();
        redraw();
        pending = progress < 1 ? frames.request(step) : undefined;
        if (progress === 1) moves.clear();
      };
      pending = frames.request(step);
    },

    /** Whether anything is still on its way. */
    moving: () => moves.size > 0,

    stop,

    /** Jumps everything to where it was heading. */
    finish() {
      stop();
      left = 0;
      apply();
      moves.clear();
    },
  };
};
