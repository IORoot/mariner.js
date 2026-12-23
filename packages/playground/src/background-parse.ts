/**
 * Parses in a worker, so that the page never waits for a layout. Only the
 * latest text matters: a layout can't be interrupted, so newer text ends the
 * worker and starts another. Where no worker can be started, the page parses.
 */
import type { MarinerMap, parse } from "mariner-js/parsing";
import { type Answer, mapIn, questionOf, READY } from "./parse-messages.ts";

/** How long a wait may be before `waiting` tells of it: small diagrams are drawn sooner. */
export const NOTE_MS = 400;

/** What this needs of a Worker. */
export type ParseWorker = Pick<Worker, "onmessage" | "onerror" | "postMessage" | "terminate">;

export interface BackgroundParseOptions {
  /** Starts a worker, which says `READY`. May throw. */
  start(): ParseWorker;
  /** Parses where there is no worker. */
  readonly onPage: typeof parse;
  /** A wait has gone on for `NOTE_MS`, or such a wait is over. */
  waiting?(on: boolean): void;
}

/** One `parse` under way. */
interface Job {
  readonly source: string;
  readonly previous: MarinerMap | undefined;
  readonly result: Promise<MarinerMap | undefined>;
  resolve(map: MarinerMap | undefined): void;
  reject(error: unknown): void;
}

/**
 * Gives a `parse` that takes the Map to keep close to, if any, and rejects as
 * the library's does. It resolves to `undefined` if a later call ended it.
 */
export const createBackgroundParse = ({ start, onPage, waiting = () => {} }: BackgroundParseOptions) => {
  let worker: ParseWorker | undefined;
  /** Whether `worker` can be asked yet. */
  let ready = false;
  /** Whether workers can be started here, as far as is known. */
  let startable = true;
  let running: Job | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let told = false;

  /** Settles `job`, unless a later one has ended it. */
  const finish = (job: Job, settle: () => void) => {
    if (job !== running) return;
    running = undefined;
    clearTimeout(timer);
    timer = undefined;
    if (told) waiting((told = false));
    settle();
  };

  const parseOnPage = (job: Job) => {
    onPage(job.source, job.previous ? { previous: job.previous } : {}).then(
      (map) => finish(job, () => job.resolve(map)),
      (error: unknown) => finish(job, () => job.reject(error)),
    );
  };

  const endWorker = () => {
    worker?.terminate();
    worker = undefined;
    ready = false;
  };

  const startWorker = () => {
    const started = start();
    worker = started;
    started.onmessage = ({ data }: MessageEvent<Answer | typeof READY>) => {
      // Ended, with this already on its way.
      if (worker !== started) return;
      if (data === READY) {
        ready = true;
        if (running) started.postMessage(questionOf(running.source, running.previous));
        return;
      }
      const job = running;
      if (!job) return;
      finish(job, () => {
        try {
          job.resolve(mapIn(data));
        } catch (error) {
          job.reject(error);
        }
      });
    };
    started.onerror = ({ message }) => {
      if (worker !== started) return;
      // One that never got as far as being ready had nothing to do with the text.
      startable = ready;
      endWorker();
      const job = running;
      if (!job) return;
      if (startable) finish(job, () => job.reject(new Error(`The layout stopped: ${message || "the worker failed"}`)));
      else parseOnPage(job);
    };
  };

  const begin = (job: Job) => {
    if (!startable) return parseOnPage(job);
    if (worker) {
      // If it isn't ready it asks for the latest once it is.
      if (ready) worker.postMessage(questionOf(job.source, job.previous));
      return;
    }
    try {
      startWorker();
    } catch {
      startable = false;
      parseOnPage(job);
    }
  };

  return (source: string, previous?: MarinerMap): Promise<MarinerMap | undefined> => {
    if (running?.source === source && running.previous === previous) return running.result;
    if (running) {
      running.resolve(undefined);
      if (ready) endWorker();
    }
    // Not begun again for newer text: it is the same wait to whoever is waiting.
    timer ??= setTimeout(() => waiting((told = true)), NOTE_MS);
    let settle!: Pick<Job, "resolve" | "reject">;
    const result = new Promise<MarinerMap | undefined>((resolve, reject) => (settle = { resolve, reject }));
    running = { source, previous, result, ...settle };
    begin(running);
    return result;
  };
};
