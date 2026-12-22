import { expect, test } from "vitest";
import { DEFAULT_THICKNESS, HEAD_SHAPES, type MapLink } from "@mariner/core";
import type { Mesh, MeshBasicMaterial, Object3D } from "three";
import { bodyPath, cable, headOn } from "../src/cables.ts";
import { HEAD_FACTORS, headFlat } from "../src/heads.ts";

const link: MapLink = {
  id: "wan1",
  from: "a",
  to: "b",
  style: "solid",
  arrows: "none",
  path: [
    { x: 0, y: 0, z: 0 },
    { x: 10, y: 0, z: 0 },
  ],
};

/** The cable's ribbon, measured across: a flat line along x is as wide in three's z. */
const ribbon = (group: Object3D) => {
  const mesh = group.children[0] as Mesh;
  mesh.geometry.computeBoundingBox();
  const box = mesh.geometry.boundingBox!;
  return { width: box.max.z - box.min.z, colour: (mesh.material as MeshBasicMaterial).color.getHexString() };
};

test("a Link's line gets wider and takes its band's colour from the higher of its bandwidth values, and its label shows both when shown", () => {
  expect(ribbon(cable(link, "#ffffff")).width).toBeCloseTo(0.1);

  // 80 is 1.8 times the solid width, and amber whatever colour the Source gave.
  const busy = { ...link, bandwidth: { up: 30, down: 80, colour: "#f59f00" } };
  expect(ribbon(cable(busy, "#ffffff"))).toEqual({ width: expect.closeTo(0.18), colour: "f59f00" });
  const labelled = (one: MapLink) =>
    cable(one, "#ffffff").children.find((child: Object3D) => child.userData.parts !== undefined)?.userData;
  expect(labelled(busy)).toBeUndefined();

  const live = {
    "bw-down": { value: 80, unit: "%", colour: "#f59f00" },
    "bw-up": { value: 30, unit: "%" },
    note: { value: "*ok*" },
  };
  expect(labelled({ ...busy, label: "WAN", live })).toEqual({
    label: "WAN",
    parts: [{ text: "up 30 %" }, { text: "down 80 %", colour: "#f59f00" }, { text: "note *ok*" }],
  });
});

test("an arrowhead's tip is on the line's end, and the line stops at its base", () => {
  // Down then a 3-4-5 diagonal, with a short last leg that the head is longer than.
  const path = [
    { x: 0, y: 0, z: 0 },
    { x: 0, y: -6, z: 0 },
    { x: 0.6, y: -5.2, z: 0 },
  ];
  const [[tip, left, right]] = headOn(path, true, { shape: "arrow", length: 1.5, width: 1.5, stem: 0.1 }) as [
    [MapLink["path"][number], MapLink["path"][number], MapLink["path"][number]],
  ];
  expect(tip).toEqual(path[2]);
  expect((left!.x + right!.x) / 2).toBeCloseTo(-0.3);
  expect((left!.y + right!.y) / 2).toBeCloseTo(-6.4);
  // The body stops no further back than the corner, and only at an end with a head.
  const headed: MapLink = { ...link, arrows: "forward", arrowSize: 1.5, path };
  expect(bodyPath(headed)).toEqual(path.slice(0, 2));
  expect(bodyPath({ ...headed, arrows: "none" })).toEqual(path);
  // On a long enough leg: the head's length back, and the line's end cap (half its width) more.
  const straight = [path[0]!, { x: 10, y: 0, z: 0 }];
  expect(bodyPath({ ...headed, path: straight }).at(-1)!.x).toBeCloseTo(10 - 1.5 - DEFAULT_THICKNESS / 2);
  // Each end has its own size: the line stops short of each head by that head's length.
  const unlike = bodyPath({ ...headed, arrows: "both", startHeadSize: 0.6, endHeadSize: 1.5, path: straight });
  expect(unlike[0]!.x).toBeCloseTo(0.6 + DEFAULT_THICKNESS / 2);
  expect(unlike.at(-1)!.x).toBeCloseTo(10 - 1.5 - DEFAULT_THICKNESS / 2);
});

test("every head shape reaches the line's end and stays within its length", () => {
  for (const shape of HEAD_SHAPES) {
    const along = headFlat(shape, 1, 1, 0.16, 0.1).flatMap((triangle) => triangle.map(([u]) => u));
    if (shape === "none") expect(along).toEqual([]);
    else {
      expect(Math.min(...along), shape).toBeCloseTo(0);
      expect(Math.max(...along), shape).toBeLessThanOrEqual(HEAD_FACTORS[shape].length + 1e-9);
    }
  }
});
