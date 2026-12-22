import { traffic } from "../src/traffic.ts";
import type { MapLink } from "@mariner/core";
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

test("traffic flows the way the arrows point, flat like its line, and the text can choose or stop it", () => {
  const link = {
    id: "a>b",
    from: "a",
    to: "b",
    style: "solid",
    arrows: "forward",
    path: [
      { x: 0, y: 0, z: 0 },
      { x: 20, y: 0, z: 0 },
    ],
  } as const;
  const look = { kind: "pulses", colour: "#ffffff" } as const;
  const flow = (extra: Partial<MapLink>) => {
    const mesh = traffic({ ...link, ...extra }, look);
    if (!mesh) return undefined;
    expect(mesh.visible).toBe(false);
    const { position, flow } = mesh.geometry.attributes;
    mesh.geometry.computeBoundingBox();
    expect(mesh.geometry.boundingBox!.max.y - mesh.geometry.boundingBox!.min.y).toBe(0);
    /** Which way each stream runs: `flow` at the far end less that at the near one. */
    return Array.from({ length: position!.count / 6 }, (_, i) =>
      Math.sign((flow!.getX(i * 6 + 1) - flow!.getX(i * 6)) * (position!.getX(i * 6 + 1) - position!.getX(i * 6))),
    );
  };
  expect(flow({})).toEqual([1]);
  expect(flow({ arrows: "both" })).toEqual([1, -1]);
  expect(flow({ arrows: "none" })).toBeUndefined();
  expect(flow({ arrows: "none", traffic: "dots" })).toEqual([1]);
  expect(flow({ traffic: "none" })).toBeUndefined();

  const width = (extra: Partial<MapLink>) => {
    const mesh = traffic({ ...link, ...extra }, look)!;
    mesh.geometry.computeBoundingBox();
    return mesh.geometry.boundingBox!.max.z - mesh.geometry.boundingBox!.min.z;
  };
  expect(width({})).toBeCloseTo(0.6);
  expect(width({ traffic: "pixels" })).toBeCloseTo(1);
  expect(width({ traffic: "pixels", trafficWidth: 0.4 })).toBeCloseTo(0.4);
  expect(width({ trafficWidth: 0.4, thickness: 0.5 })).toBeCloseTo(0.4);
});
