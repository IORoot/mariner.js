import { Vector3 } from "three";
import { expect, test } from "vitest";
import { createMotion, MOVE_MS } from "../src/motion.ts";

test("slides moved nodes to their new places, carrying on from mid-flight", () => {
  let next: ((time: number) => void) | undefined;
  const motion = createMotion(() => {}, {
    request: (frame) => {
      next = frame;
      return 1;
    },
    cancel: () => {
      next = undefined;
    },
  });
  const at = (x: number) => new Map([["a", { x, y: 0, z: 0 }]]);
  const mesh = new Vector3(10, 0, 0);

  motion.start(at(0), at(10), new Map([["a", [mesh]]]));
  expect(mesh.x).toBe(0);
  next!(performance.now() + MOVE_MS / 2);
  expect(mesh.x).toBeCloseTo(5, 0);

  // A second move starts from where the node is showing, not where it was headed.
  const rebuilt = new Vector3(20, 0, 0);
  const showing = mesh.x;
  motion.start(at(10), at(20), new Map([["a", [rebuilt]]]));
  expect(rebuilt.x).toBeCloseTo(showing);
  next!(performance.now() + MOVE_MS);
  expect(rebuilt.x).toBe(20);
});
