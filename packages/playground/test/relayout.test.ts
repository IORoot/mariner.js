import { expect, test, vi } from "vitest";
import { createAutoRelayout } from "../src/relayout.ts";

test("re-lays out on the interval, holding off while the user is busy", () => {
  vi.useFakeTimers();
  let busy = false;
  const relayout = vi.fn();
  const auto = createAutoRelayout({ busy: () => busy, relayout });

  auto.every(5000);
  vi.advanceTimersByTime(10_000);
  expect(relayout).toHaveBeenCalledTimes(2);

  busy = true;
  vi.advanceTimersByTime(20_000);
  expect(relayout).toHaveBeenCalledTimes(2);
  // Runs soon after the user lets go, not a whole interval later.
  busy = false;
  vi.advanceTimersByTime(250);
  expect(relayout).toHaveBeenCalledTimes(3);

  auto.every(0);
  vi.advanceTimersByTime(60_000);
  expect(relayout).toHaveBeenCalledTimes(3);
  vi.useRealTimers();
});
