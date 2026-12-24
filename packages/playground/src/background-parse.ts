/**
 * Parses in a worker, so that the page never waits for a layout. Only the
 * latest text matters: a layout can't be interrupted, so newer text ends the
 * worker and starts another. Where no worker can be started, the page parses.
 * Pictures are the exception: each is parsed in its turn, for as long as `PICTURE_MS`.
 */
import type { MarinerMap, parse } from "mariner-js/parsing";
import { type Answer, mapIn, questionOf, READY } from "./parse-messages.ts";

/** How long a wait may be before `waiting` tells of it: small diagrams are drawn sooner. */
export const NOTE_MS = 400;

/** How long a picture's layout may take. A worker can die without a word, and would hold up all the pictures after it. */
export const PICTURE_MS = 60_000;

/** What this needs of a Worker. */
export type ParseWorker = Pick<Worker, "onmessage" | "onmessageerror" | "onerror" | "postMessage" | "terminate">;

export interface BackgroundParseOptions {
  /** Starts a worker, which says `READY`. May throw. */
  start(): ParseWorker;
  /** Parses where there is no worker. */
  readonly onPage: typeof parse;
  /** A wait has gone on for `NOTE_MS`, or such a wait is over. */
  waiting?(on: boolean): void;
  /** Milliseconds a parse may take before it is ended and rejects. None by default: a large diagram is slow, not stuck. */
  readonly limit?: number;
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
export const createBackgroundParse = ({ start, onPage, waiting = () => {}, limit }: BackgroundParseOptions) => {
  let worker: ParseWorker | undefined;
  /** Whether `worker` can be asked yet. */
  let ready = false;
  /** Whether workers can be started here, as far as is known. */
  let startable = true;
  let running: Job | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let told = false;
  let limiter: ReturnType<typeof setTimeout> | undefined;

  /** Settles `job`, unless a later one has ended it. */
  const finish = (job: Job, settle: () => void) => {
    if (job !== running) return;
    running = undefined;
    clearTimeout(limiter);
    clearTimeout(timer);
    timer = undefined;
    if (told) {
      told = false;
      waiting(false);
    }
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

  /** The worker is of no more use. */
  const stopped = (why: string) => {
    // One that never got as far as being ready had nothing to do with the text.
    startable = ready;
    endWorker();
    const job = running;
    if (!job) return;
    if (startable) finish(job, () => job.reject(new Error(`The layout stopped: ${why}`)));
    else parseOnPage(job);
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
      if (worker === started) stopped(message || "the worker failed");
    };
    started.onmessageerror = () => {
      if (worker === started) stopped("its answer couldn't be read");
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
      clearTimeout(limiter);
      running.resolve(undefined);
      if (ready) endWorker();
    }
    // Not begun again for newer text: it is the same wait to whoever is waiting.
    timer ??= setTimeout(() => {
      told = true;
      waiting(true);
    }, NOTE_MS);
    let settle!: Pick<Job, "resolve" | "reject">;
    const result = new Promise<MarinerMap | undefined>((resolve, reject) => (settle = { resolve, reject }));
    const job: Job = { source, previous, result, ...settle };
    running = job;
    if (limit !== undefined) {
      limiter = setTimeout(() => {
        endWorker();
        finish(job, () => job.reject(new Error("The layout took too long")));
      }, limit);
    }
    begin(job);
    return result;
  };
};

/**
 * Gives a `parse` for pictures of other diagrams, each after those asked for
 * before it. It resolves to `undefined` if a picture is no longer `wanted` in its turn.
 */
export const createParseInTurn = (options: Pick<BackgroundParseOptions, "start" | "onPage">) => {
  const parsePicture = createBackgroundParse({ ...options, limit: PICTURE_MS });
  let last: Promise<unknown> = Promise.resolve();
  return (source: string, wanted: () => boolean): Promise<MarinerMap | undefined> => {
    const parsed = last.then(() => (wanted() ? parsePicture(source) : undefined));
    last = parsed.catch(() => {});
    return parsed;
  };
};
