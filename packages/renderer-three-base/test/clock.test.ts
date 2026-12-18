import type { MapLink } from "@infrastructuremap/core";
import { Group, type Mesh, Object3D } from "three";
import { expect, test } from "vitest";
import { cable } from "../src/cables.ts";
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

test("pulses travel along a cable the way its arrows point, lying flat like it", () => {
  const path = [{ x: 0, y: 0, z: 0 }, { x: 24, y: 0, z: 0 }];
  /** Where each pulse is along the path at a moment, and how high it reaches. */
  const pulses = (arrows: MapLink["arrows"], seconds: number) => {
    const drawn = cable({ id: "a>b", from: "a", to: "b", style: "solid", arrows, path }, "#ffffff", "#0000ff");
    const moving = drawn.children.find((child) => child.userData.animate) as Mesh | undefined;
    if (!moving) return { along: [], height: 0 };
    (moving.userData.animate as (seconds: number) => void)(seconds);
    const corners = moving.geometry.getAttribute("position");
    const along: number[] = [];
    let height = 0;
    for (let first = 0; first < corners.count; first += 6) {
      let sum = 0;
      for (let i = first; i < first + 6; i++) {
        sum += corners.getX(i);
        height = Math.max(height, Math.abs(corners.getY(i)));
      }
      along.push(sum / 6);
    }
    return { along, height };
  };
  const moved = (arrows: MapLink["arrows"]) => {
    const before = pulses(arrows, 1).along;
    return pulses(arrows, 1.1).along.map((x, i) => Math.sign(x - before[i]!));
  };

  expect(new Set(moved("forward"))).toEqual(new Set([1]));
  expect(new Set(moved("both"))).toEqual(new Set([1, -1]));
  expect(moved("none")).toEqual([]);
  expect(pulses("both", 1).height).toBe(0);
});
