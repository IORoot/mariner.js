import { expect, test } from "vitest";
import { createResolution } from "../src/resolution.ts";

test("resolution falls while animation frames are slow and that helps, and comes back", () => {
  const resolution = createResolution();
  let time = 0;
  /** Runs for `seconds` with frames as far apart as `interval` says they are at each resolution. */
  const run = (seconds: number, interval: (ratio: number) => number) => {
    for (const end = time + seconds * 1000; time < end; ) {
      time += interval(resolution.ratio(2));
      resolution.frame(time, 2);
    }
    return resolution.ratio(2);
  };
  const smooth = () => 16.7;
  /** As on a GPU busy elsewhere: only the fewest pixels keep up. */
  const busy = (ratio: number) => (ratio > 1 ? 33 : 16.7);

  expect(run(20, smooth)).toBe(2);
  expect(run(10, busy)).toBe(1);
  expect(run(200, smooth)).toBe(2);
  // Something other than the pixels holds the frames up, e.g. a power saver: nothing to gain.
  expect(run(10, () => 33)).toBe(2);
  // A screen with nothing to give up is left alone.
  expect(resolution.ratio(1)).toBe(1);
});
