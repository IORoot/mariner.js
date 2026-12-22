/** Runs a lesson's steps, one at a time, on the real page. */
import type { Lesson, Step } from "./schema.ts";
import { type Stage, Stopped } from "./stage.ts";
import { type Context, handlers, type Host } from "./steps.ts";

export interface PlayerOptions {
  readonly host: Host;
  readonly stage: Stage;
  /** The element `data-lesson` names, if the page has it. */
  lookup(target: string): HTMLElement | null;
}

/** Plays `lesson` until it ends or `signal` aborts. Resolves `"finished"` or `"stopped"`; rejects on a broken lesson. */
export const play = async (
  lesson: Lesson,
  { host, stage, lookup }: PlayerOptions,
  signal: AbortSignal,
): Promise<"finished" | "stopped"> => {
  const context: Context = {
    host,
    stage,
    signal,
    find(target) {
      const found = lookup(target);
      if (!found) throw new Error(`Lesson "${lesson.id}": no element is marked data-lesson="${target}"`);
      return found;
    },
  };
  try {
    for (const step of lesson.steps) {
      if (signal.aborted) throw new Stopped();
      await (handlers[step.type] as (step: Step, context: Context) => Promise<void>)(step, context);
    }
    return "finished";
  } catch (error) {
    if (error instanceof Stopped) return "stopped";
    throw error;
  }
};
