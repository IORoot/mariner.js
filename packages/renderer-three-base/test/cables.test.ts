import { expect, test } from "vitest";
import type { MapLink } from "@mariner/core";
import type { Mesh, MeshBasicMaterial, Object3D } from "three";
import { cable, headCentres, headCorners, spotAt } from "../src/cables.ts";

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
  expect(ribbon(cable(link, "#ffffff")).width).toBeCloseTo(0.25);

  // 80 is 1.8 times the solid width, and amber whatever colour the Source gave.
  const busy = { ...link, bandwidth: { up: 30, down: 80, colour: "#f59f00" } };
  expect(ribbon(cable(busy, "#ffffff"))).toEqual({ width: expect.closeTo(0.45), colour: "f59f00" });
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

test("an arrowhead sits back from a node and at a loose end, and points out along the leg the line ends on", () => {
  // Down then across: the last leg runs along +x from (0, -6).
  const elbow = [
    { x: 0, y: 0, z: 0 },
    { x: 0, y: -6, z: 0 },
    { x: 10, y: -6, z: 0 },
  ];
  expect(spotAt(elbow, 17)).toMatchObject({ at: { x: 11, y: -6 }, dir: { x: 1, y: 0 } });
  const xy = (corners: readonly { x: number; y: number }[]) => corners.map(({ x, y }) => [x, y]);
  expect(xy(headCorners(elbow, 15.5, true, 1.5, 1.5))).toEqual([
    [10.25, -6],
    [8.75, -5.25],
    [8.75, -6.75],
  ]);

  const ground: MapLink = {
    id: "connection1",
    fromPoint: { x: 0, y: 0 },
    toPoint: { x: 10, y: 0 },
    style: "solid",
    arrows: "both",
    path: link.path,
  };
  expect(headCentres(ground, 2.5, 0.75)).toEqual({ start: 0.75, end: 9.25 });
  expect(headCentres(link, 2.5, 0.75)).toEqual({ start: 2.5, end: 7.5 });
});
