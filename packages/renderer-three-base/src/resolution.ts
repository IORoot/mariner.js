/**
 * How many pixels to draw while animating. A frame costs the GPU mostly by its
 * pixels, so on a dense screen whose frames come late (a slow or busy GPU) the
 * resolution is stepped down, and tried higher again once they have been on time
 * for a while.
 */

/** Device pixel ratios to fall back to. */
const STEPS = [1.5, 1];
/** Mean frame interval above this (under 50 fps) is too slow. */
const SLOW_MS = 20;
const WINDOW_MS = 1000;
/** Slow windows in a row before stepping down: a passing hitch isn't load. */
const PATIENCE = 2;
/** A step down must shorten frames by this much to be worth the softer picture. */
const GAIN = 0.9;
/** On-time frames for this long before trying a step up; doubled each time that fails. */
const RETRY_MS = 10_000;
const MAX_RETRY_MS = 160_000;
/** A longer gap means the clock was paused, not that a frame was slow. */
const STALL_MS = 500;

export const createResolution = () => {
  /** Steps taken down from the full ratio. */
  let level = 0;
  let last: number | undefined;
  let span = 0;
  let count = 0;
  /** The first window holds start-up, and the one after a change the resize. */
  let settling = true;
  let slow = 0;
  let calm = 0;
  let retry = RETRY_MS;
  /** No stepping down before this: the last try gained nothing. */
  let held = 0;
  /** Mean interval before the first step down, to see whether stepping down gains anything. */
  let before = 0;
  /** A step up was made and no window has shown how it went. */
  let probing = false;

  const ratios = (full: number) => [full, ...STEPS.filter((step) => step < full)];

  const ratio = (full: number) => {
    const all = ratios(full);
    return all[Math.min(level, all.length - 1)]!;
  };

  const move = (by: number) => {
    level += by;
    settling = true;
    slow = calm = 0;
  };

  const judge = (mean: number, time: number, full: number) => {
    const late = mean > SLOW_MS;
    const bottom = ratios(full).length - 1;
    const failed = probing && late;
    probing = false;
    if (failed) {
      retry = Math.min(MAX_RETRY_MS, retry * 2);
      move(1);
    } else if (!late) {
      slow = 0;
      calm += WINDOW_MS;
      if (level > 0 && calm >= retry) {
        move(-1);
        probing = true;
      }
    } else if (level >= bottom && level > 0 && mean > before * GAIN) {
      // Fewer pixels changed nothing, so something else is holding the frames up.
      move(-level);
      held = time + retry;
      retry = Math.min(MAX_RETRY_MS, retry * 2);
    } else {
      calm = 0;
      // Once stepping down, carry straight on: the patience has been shown.
      if (level < bottom && time >= held && (level > 0 || ++slow >= PATIENCE)) {
        if (level === 0) before = mean;
        move(1);
      }
    }
  };

  return {
    /** The device pixel ratio to draw at, given the most that is wanted. */
    ratio,

    /** Call for each animation frame, with its time in ms. */
    frame(time: number, full: number) {
      const interval = last === undefined ? undefined : time - last;
      last = time;
      if (interval === undefined || interval > STALL_MS) {
        span = count = 0;
        return;
      }
      span += interval;
      count++;
      if (span < WINDOW_MS) return;
      const mean = span / count;
      span = count = 0;
      if (settling) settling = false;
      else judge(mean, time, full);
    },
  };
};
