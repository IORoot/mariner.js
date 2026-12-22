import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { play } from "../src/learn/player.ts";
import { Pace } from "../src/learn/pace.ts";
import { readCaptions, readingMs, writeCaptions } from "../src/learn/captions.ts";
import type { Stage } from "../src/learn/stage.ts";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const run = (steps: object[], pace: Pace, signal = new AbortController().signal) => {
  const shown: string[] = [];
  const stage = { caption: (text: string) => shown.push(text) } as unknown as Stage;
  const done = play(
    { id: "t", title: "T", icon: "", steps } as never,
    { host: {} as never, stage, lookup: () => null },
    signal,
    pace,
  );
  return { shown, done };
};

// A short caption holds for the minimum reading time, 1500 ms.
const steps = [
  { type: "caption", text: "one" },
  { type: "caption", text: "two" },
];

test("pausing holds the lesson mid-wait, and resuming finishes only the time that was left", async () => {
  const pace = new Pace();
  const { shown, done } = run(steps, pace);
  await vi.advanceTimersByTimeAsync(600);
  pace.set(true);
  await vi.advanceTimersByTimeAsync(10_000);
  expect(shown).toEqual(["one"]);
  pace.set(false);
  await vi.advanceTimersByTimeAsync(899);
  expect(shown).toEqual(["one"]);
  await vi.advanceTimersByTimeAsync(2);
  expect(shown).toEqual(["one", "two"]);
  await vi.advanceTimersByTimeAsync(1500);
  expect(await done).toBe("finished");
});

test("skip step ends the current step at once and carries on with the next", async () => {
  const pace = new Pace();
  const { shown, done } = run(steps, pace);
  await vi.advanceTimersByTimeAsync(100);
  pace.skip();
  await vi.advanceTimersByTimeAsync(0);
  expect(shown).toEqual(["one", "two"]);
  pace.skip();
  expect(await done).toBe("finished");
});

test("stopping while paused ends the lesson", async () => {
  const pace = new Pace();
  const stop = new AbortController();
  const { shown, done } = run(steps, pace, stop.signal);
  await vi.advanceTimersByTimeAsync(100);
  pace.set(true);
  stop.abort();
  expect(await done).toBe("stopped");
  expect(shown).toEqual(["one"]);
});

test("a caption holds for reading time that follows its length, within limits", () => {
  expect(readingMs("Hi")).toBe(1500);
  expect(readingMs("x".repeat(60))).toBeGreaterThan(readingMs("x".repeat(30)));
  expect(readingMs("x".repeat(5000))).toBe(8000);
});

test("skipping a hands-on step ends the lesson as skipped, not finished", async () => {
  const element = {
    dataset: {} as Record<string, string>,
    scrollIntoView: () => {},
    classList: { add() {}, remove() {} },
    addEventListener() {},
    removeEventListener() {},
  };
  const pace = new Pace();
  const stage = { caption() {}, moveCursor: async () => ({ x: 0, y: 0 }) } as unknown as Stage;
  const done = play(
    { id: "t", title: "T", icon: "", steps: [{ type: "waitForUser", target: "x", until: "click" }] } as never,
    { host: { text: () => "" } as never, stage, lookup: () => element as never },
    new AbortController().signal,
    pace,
  );
  await vi.advanceTimersByTimeAsync(1000);
  pace.skip();
  expect(await done).toBe("skipped");
});

test("the captions choice is saved, and defaults to on", () => {
  const data = new Map<string, string>();
  const storage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
  expect(readCaptions(storage)).toBe(true);
  writeCaptions(false, storage);
  expect(data.get("mariner.lessons.captions")).toBe("off");
  expect(readCaptions(storage)).toBe(false);
});
