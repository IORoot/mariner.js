import { type Camera, DEFAULT_CAMERA } from "@infrastructuremap/core";
import { OrthographicCamera, Vector3 } from "three";
import { expect, test } from "vitest";
import { panBy, spinAt, zoomAt } from "../src/controls.ts";

/**
 * Where a ground point (units from the diagram's centre) lands, in px from the
 * canvas centre, as Three.js projects it for the spec's isometric camera.
 */
const onScreen = ({ panX, panY, zoom, yaw }: Camera, x: number, y: number) => {
  const [width, height, tilt, spin] = [800, 600, Math.atan(Math.SQRT1_2), ((45 + yaw) * Math.PI) / 180];
  const half = (size: number) => size / (2 * 8 * zoom);
  const camera = new OrthographicCamera(-half(width), half(width), half(height), -half(height), 0, 4000);
  const target = new Vector3(panX, 0, panY);
  camera.position
    .set(Math.cos(tilt) * Math.sin(spin), Math.sin(tilt), Math.cos(tilt) * Math.cos(spin))
    .multiplyScalar(1000)
    .add(target);
  camera.lookAt(target);
  camera.updateMatrixWorld();
  const projected = new Vector3(x, 0, y).project(camera);
  return { x: (projected.x * width) / 2, y: (-projected.y * height) / 2 };
};

const start: Camera = { panX: 3, panY: -2, zoom: 1.5, yaw: 70 };

test("the ground follows a drag at any spin and zoom", () => {
  for (const camera of [DEFAULT_CAMERA, start]) {
    const before = onScreen(camera, 5, 7);
    const after = onScreen(panBy(camera, 40, -25), 5, 7);
    expect(after.x - before.x).toBeCloseTo(40);
    expect(after.y - before.y).toBeCloseTo(-25);
  }
});

test("zooming and twisting keep the ground under the pointer still", () => {
  const pointer = onScreen(start, 5, 7);
  const zoomed = zoomAt(start, 2, pointer.x, pointer.y);
  expect(zoomed.zoom).toBe(3);
  expect(onScreen(zoomed, 5, 7).x).toBeCloseTo(pointer.x);
  expect(onScreen(zoomed, 5, 7).y).toBeCloseTo(pointer.y);

  const spun = spinAt(start, 150, pointer.x, pointer.y);
  expect(spun.yaw).toBe(-140); // 70 + 150, wrapped
  expect(onScreen(spun, 5, 7).x).toBeCloseTo(pointer.x);
  expect(onScreen(spun, 5, 7).y).toBeCloseTo(pointer.y);
});
