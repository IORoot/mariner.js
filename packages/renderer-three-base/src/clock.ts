/**
 * The one shared clock behind every decorative animation. An object is animated
 * by setting `userData.animate` to a function of the seconds on this clock; the
 * clock finds them, so it needn't know what they are.
 */
import type { Object3D } from "three";
import { BROWSER, type Frames } from "./motion.ts";

export type Animate = (seconds: number) => void;

/** Why the clock is standing still. It runs only while there is no reason to. */
export type Pause = "off" | "reduced-motion" | "off-screen" | "hidden";

/** A gap longer than this between frames is a stall: the clock doesn't leap over it. */
const MAX_STEP_MS = 100;

export const createClock = (redraw: () => void, frames: Frames = BROWSER) => {
  const paused = new Set<Pause>();
  let parts: Animate[] = [];
  let elapsedMs = 0;
  let last: number | undefined;
  let pending: number | undefined;

  const pose = () => {
    // Until it has run, everything is left in the pose it was built in.
    if (elapsedMs > 0) for (const animate of parts) animate(elapsedMs / 1000);
  };

  const step = (time: number) => {
    if (last !== undefined) elapsedMs += Math.min(MAX_STEP_MS, Math.max(0, time - last));
    last = time;
    pose();
    redraw();
    pending = frames.request(step);
  };

  const stop = () => {
    if (pending !== undefined) frames.cancel(pending);
    pending = last = undefined;
  };

  /** Starts or stops the frames to match what there is to do. */
  const sync = () => {
    if (paused.size > 0 || parts.length === 0) stop();
    else if (pending === undefined) pending = frames.request(step);
  };

  return {
    /** Takes over from what was shown before; `draw` afterwards. */
    show(content: Object3D) {
      parts = [];
      content.traverse((object) => {
        const animate = object.userData.animate as Animate | undefined;
        if (animate) parts.push(animate);
      });
      pose();
      sync();
    },

    pause(reason: Pause, on: boolean) {
      if (on) paused.add(reason);
      else paused.delete(reason);
      sync();
    },


    stop() {
      parts = [];
      stop();
    },
  };
};
