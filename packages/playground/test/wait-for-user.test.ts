import { expect, test, vi } from "vitest";
import { Stopped } from "../src/learn/stage.ts";
import { handlers, type Context } from "../src/learn/steps.ts";

/** A target that records its highlight and lets the test click it. */
const fixture = () => {
  const classes = new Set<string>();
  let click: (() => void) | undefined;
  const target = {
    dataset: {} as Record<string, string>,
    scrollIntoView: () => {},
    classList: { add: (name: string) => classes.add(name), remove: (name: string) => classes.delete(name) },
    addEventListener: (_type: string, listener: () => void) => (click = listener),
    removeEventListener: () => (click = undefined),
  };
  let text = "";
  const captions: string[] = [];
  const abort = new AbortController();
  const context = {
    host: { text: () => text, replace: async () => {} },
    stage: { moveCursor: async () => ({ x: 0, y: 0 }), caption: (words: string) => captions.push(words) },
    signal: abort.signal,
    find: () => target,
  } as unknown as Context;
  return { classes, captions, abort, context, click: () => click?.(), type: (next: string) => (text = next) };
};

test("waitForUser highlights the target and holds until the user edits the text", async () => {
  vi.useFakeTimers();
  const page = fixture();
  let done = false;
  const waiting = handlers
    .waitForUser({ type: "waitForUser", target: "x", until: "edit", text: "Your turn" }, page.context)
    .then(() => (done = true));
  await vi.advanceTimersByTimeAsync(2000);
  expect(page.classes.has("lesson-highlight")).toBe(true);
  expect(page.captions).toEqual(["Your turn"]);
  expect(done).toBe(false);
  page.type("load-balancer");
  await vi.advanceTimersByTimeAsync(500);
  await waiting;
  expect(done).toBe(true);
  expect(page.classes.size).toBe(0);
  vi.useRealTimers();
});

test("waitForUser until click resumes on a click, and stopping ends the wait with the highlight gone", async () => {
  const page = fixture();
  const clicked = handlers.waitForUser({ type: "waitForUser", target: "x", until: "click" }, page.context);
  page.click();
  await clicked;
  expect(page.classes.size).toBe(0);

  const stopped = handlers.waitForUser({ type: "waitForUser", target: "x", until: "click" }, page.context);
  const outcome = expect(stopped).rejects.toBeInstanceOf(Stopped);
  await Promise.resolve();
  page.abort.abort();
  await outcome;
  expect(page.classes.size).toBe(0);
});

test("type puts the text into the editor a character at a time, through the host", async () => {
  vi.useFakeTimers();
  const page = fixture();
  const typed: string[] = [];
  (page.context.host as unknown as { type: (c: string) => void }).type = (c) => typed.push(c);
  const done = handlers.type({ type: "type", target: "editor", text: "ab\nc" }, page.context);
  await vi.advanceTimersByTimeAsync(5000);
  await done;
  expect(typed).toEqual(["a", "b", "\n", "c"]);
  vi.useRealTimers();
});
