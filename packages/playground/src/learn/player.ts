/** Runs a lesson's steps, one at a time, on the real page. */
import type { Lesson, Step } from "./schema.ts";
import { Pace } from "./pace.ts";
import { type Stage, Stopped } from "./stage.ts";
import { type Context, handlers, type Host } from "./steps.ts";

export interface PlayerOptions {
  readonly host: Host;
  readonly stage: Stage;
  /** The element `data-lesson` names, if the page has it. */
  lookup(target: string): HTMLElement | null;
}

/**
 * Plays `lesson` until it ends or `signal` aborts. Resolves `"finished"`, `"stopped"`, or `"skipped"` when it ended
 * but the user skipped a hands-on step on the way (so it hasn't earned a tick); rejects on a broken lesson.
 */
export const play = async (
  lesson: Lesson,
  { host, stage, lookup }: PlayerOptions,
  signal: AbortSignal,
  pace = new Pace(),
): Promise<"finished" | "stopped" | "skipped"> => {
  const context = (step: AbortSignal): Context => ({
    host,
    stage,
    signal: step,
    find(target) {
      const found = lookup(target);
      if (!found) throw new Error(`Lesson "${lesson.id}": no element is marked data-lesson="${target}"`);
      return found;
    },
  });
  let skippedHandsOn = false;
  try {
    for (const step of lesson.steps) {
      if (signal.aborted) throw new Stopped();
      try {
        await (handlers[step.type] as (step: Step, context: Context) => Promise<void>)(
          step,
          context(pace.step(signal)),
        );
      } catch (error) {
        // Only a skipped step carries on: the lesson itself is still running.
        if (!(error instanceof Stopped) || signal.aborted) throw error;
        if (step.type === "waitForUser") skippedHandsOn = true;
      }
    }
    return skippedHandsOn ? "skipped" : "finished";
  } catch (error) {
    if (error instanceof Stopped) return "stopped";
    throw error;
  }
};
