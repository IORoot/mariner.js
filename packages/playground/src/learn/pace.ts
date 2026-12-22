/** Pause, resume and skip for a playing lesson. Steps wait through `sleep`, which honours this. */
export class Stopped extends Error {
  constructor() {
    super("Lesson stopped");
  }
}

const paces = new WeakMap<AbortSignal, Pace>();

export class Pace {
  #paused = false;
  #changed = new Set<() => void>();
  #skipping: AbortController | undefined;

  get paused() {
    return this.#paused;
  }

  set(paused: boolean) {
    if (paused === this.#paused) return;
    this.#paused = paused;
    for (const listener of [...this.#changed]) listener();
  }

  /** Ends the step that is running now; the lesson goes on with the next. */
  skip() {
    this.#skipping?.abort();
  }

  /** The signal one step runs under: it aborts when the lesson stops or the step is skipped. */
  step(lesson: AbortSignal): AbortSignal {
    this.#skipping = new AbortController();
    const signal = AbortSignal.any([lesson, this.#skipping.signal]);
    paces.set(signal, this);
    paces.set(lesson, this);
    return signal;
  }

  /** Resolves with the time that passed unpaused, up to `ms`; ends early if paused. */
  waitUnpaused(ms: number, signal: AbortSignal) {
    return new Promise<number>((resolve, reject) => {
      const started = Date.now();
      const finish = (error?: Stopped) => {
        clearTimeout(timer);
        this.#changed.delete(onChange);
        signal.removeEventListener("abort", onAbort);
        if (error) reject(error);
        else resolve(Math.min(ms, Date.now() - started));
      };
      const onChange = () => finish();
      const onAbort = () => finish(new Stopped());
      const timer = setTimeout(finish, ms);
      this.#changed.add(onChange);
      signal.addEventListener("abort", onAbort, { once: true });
    });
  }

  /** Resolves once not paused. */
  resumed(signal: AbortSignal) {
    return new Promise<void>((resolve, reject) => {
      const done = () => {
        this.#changed.delete(onChange);
        signal.removeEventListener("abort", onAbort);
      };
      const onChange = () => {
        if (this.#paused) return;
        done();
        resolve();
      };
      const onAbort = () => (done(), reject(new Stopped()));
      this.#changed.add(onChange);
      signal.addEventListener("abort", onAbort, { once: true });
    });
  }
}

/** Waits `ms` of unpaused time, rejecting with `Stopped` as soon as the signal aborts. */
export const sleepWithPace = async (ms: number, signal: AbortSignal, pace: Pace) => {
  let left = ms;
  while (left > 0) {
    if (signal.aborted) throw new Stopped();
    if (pace.paused) await pace.resumed(signal);
    else left -= await pace.waitUnpaused(left, signal);
  }
  if (signal.aborted) throw new Stopped();
};

export const paceOf = (signal: AbortSignal) => paces.get(signal);
