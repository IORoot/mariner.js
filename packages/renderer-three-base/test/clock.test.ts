import { Group, Object3D } from "three";
import { expect, test } from "vitest";
import { createClock } from "../src/clock.ts";

test("one clock drives every animated part, and stops while paused or switched off", () => {
  let next: ((time: number) => void) | undefined;
  const frames = { request: (frame: (time: number) => void) => ((next = frame), 1), cancel: () => (next = undefined) };
  const tick = (time: number) => {
    const frame = next!;
    next = undefined;
    frame(time);
  };
  const seen: number[] = [];
  const part = new Object3D();
  part.userData.animate = (seconds: number) => seen.push(seconds);
  const content = new Group().add(new Group().add(part));
  let drawn = 0;
  const clock = createClock(() => drawn++, frames);

  // Nothing that moves, no frames.
  clock.show(new Group());
  expect(next).toBeUndefined();

  clock.show(content);
  tick(1000);
  tick(1050);
  expect(seen.at(-1)).toBeCloseTo(0.05);
  expect(drawn).toBeGreaterThan(0);

  clock.pause("hidden", true);
  clock.pause("off-screen", true);
  clock.pause("hidden", false);
  expect(next).toBeUndefined();
  // Time spent paused doesn't count, and new objects take up the current pose.
  clock.pause("off-screen", false);
  tick(90_000);
  tick(90_050);
  expect(seen.at(-1)).toBeCloseTo(0.1);
  clock.show(content);
  expect(seen.at(-1)).toBeCloseTo(0.1);

  // Switched off before anything is shown: parts are left as they were built.
  const off = createClock(() => {}, frames);
  off.pause("off", true);
  next = undefined;
  const posed = seen.length;
  off.show(content);
  expect([next, seen.length]).toEqual([undefined, posed]);
});
