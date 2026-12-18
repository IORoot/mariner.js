import type { InfraMap } from "@infrastructuremap/core";
import { OrthographicCamera } from "three";
import { expect, test } from "vitest";
import { onScreenCounts } from "../src/meter.ts";

const node = (id: string, x: number, y: number) => ({
  id,
  type: "server",
  position: { x, y, z: 0 },
  size: { width: 2, depth: 2, height: 2 },
});
const link = (id: string, ...points: [number, number][]) => ({
  id,
  from: "a",
  to: "b",
  style: "solid" as const,
  arrows: "none" as const,
  path: points.map(([x, y]) => ({ x, y, z: 0 })),
});

test("counts the nodes and links the camera can see", () => {
  // Straight down onto the square from -10 to 10 on the ground.
  const camera = new OrthographicCamera(-10, 10, 10, -10, 0, 100);
  camera.position.set(0, 50, 0);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const map: InfraMap = {
    version: 1,
    nodes: [node("inside", 0, 0), node("straddling", 9, 0), node("outside", 30, 0)],
    links: [
      link("crossing", [-30, 0], [30, 0]),
      link("outside", [-30, 30], [30, 30]),
      // Its bounding box covers the view, but the cable goes round it.
      link("round", [-30, 30], [30, 30], [30, -30]),
    ],
  };

  expect(onScreenCounts(map, camera)).toEqual({ nodes: 2, links: 1 });
});
