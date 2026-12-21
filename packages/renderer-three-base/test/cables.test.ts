import { expect, test } from "vitest";
import type { MapLink } from "@mariner/core";
import type { Mesh, MeshBasicMaterial, Object3D } from "three";
import { cable, headCentres } from "../src/cables.ts";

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

test("an arrowhead on a loose end sits at the end, and one on a node sits back from it, whichever end it is", () => {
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
