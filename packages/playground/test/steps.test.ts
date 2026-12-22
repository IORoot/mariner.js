import { expect, test, vi } from "vitest";
import { handlers, type Context } from "../src/learn/steps.ts";

test("type puts the text into the editor a character at a time, through the host", async () => {
  vi.useFakeTimers();
  const typed: string[] = [];
  const context = {
    host: { type: (character: string) => typed.push(character), reveal: () => {} },
    stage: { moveCursor: async () => ({ x: 0, y: 0 }) },
    signal: new AbortController().signal,
    find: () => ({ scrollIntoView: () => {} }),
  } as unknown as Context;
  const done = handlers.type({ type: "type", target: "editor", text: "ab\nc" }, context);
  await vi.advanceTimersByTimeAsync(5000);
  await done;
  expect(typed).toEqual(["a", "b", "\n", "c"]);
  vi.useRealTimers();
});
