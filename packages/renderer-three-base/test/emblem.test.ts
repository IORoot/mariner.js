import { type MapNode, registerEntities } from "@mariner/core";
import { Box3, BoxGeometry, Group, Mesh } from "three";
import { expect, test } from "vitest";
import { emblem, emblemOf } from "../src/emblem.ts";
import { faceUpObjects } from "../src/flip.ts";

const size = { width: 10, depth: 8, height: 11 };
registerEntities({
  types: {
    holder: { size, holds: true, colourRoles: ["body"] },
    plain: { size, colourRoles: ["body"] },
    bare: { size, holds: true, emblem: false, colourRoles: ["body"] },
  },
});

const platform = (more: Partial<MapNode> = {}): MapNode => ({
  id: "p",
  type: "holder",
  position: { x: 0, y: 0, z: 0 },
  size: { width: 40, depth: 30, height: 1 },
  ...more,
});
const model = () => new Mesh(new BoxGeometry(10, 11, 8).translate(5, 5.5, 4));
const bounds = (node: MapNode) => new Box3().setFromObject(emblem(node, model()));

test("only a type that holds others has an emblem, and it stands in the top right corner, turning with its platform", () => {
  expect(emblemOf(platform({ type: "plain" }))).toBeUndefined();
  expect(emblemOf(platform({ type: "bare" }))).toBeUndefined();
  expect(emblemOf(platform({ rotate: 90, childCount: 2 }))).toMatchObject({ id: "p", size });
  expect(emblemOf(platform({ rotate: 90 }))).not.toHaveProperty("rotate");

  // Which edges it is by, seen from above: right is x, the front is z.
  const corner = (node: MapNode) => {
    const { min, max } = bounds(node);
    expect(min.y).toBeCloseTo(1);
    for (const at of [min.x, min.z, 40 - max.x, 30 - max.z]) expect(at).toBeGreaterThanOrEqual(0);
    return [min.x > 40 - max.x ? "right" : "left", min.z > 30 - max.z ? "front" : "back"];
  };
  expect(corner(platform())).toEqual(["right", "back"]);
  expect(corner(platform({ rotate: 90 }))).toEqual(["right", "front"]);
  expect(corner(platform({ rotate: 180 }))).toEqual(["left", "front"]);
  expect(corner(platform({ rotate: 270 }))).toEqual(["left", "back"]);
});

test("Flip tips the emblem up and leaves its platform as it is", () => {
  const slab = new Group();
  slab.userData.ref = { kind: "node", id: "p" };
  slab.add(emblem(platform(), model()));
  const built = new Group();
  built.add(slab);
  const before = new Box3().setFromObject(slab);

  const child = platform({ id: "c", type: "plain", parent: "p" });
  faceUpObjects(built, { version: 1, nodes: [platform(), child], links: [] });

  expect(built.children).toEqual([slab]);
  const after = new Box3().setFromObject(slab);
  const height = ({ min, max }: Box3) => max.y - min.y;
  // It lies on its back, so it is as high as it was deep.
  expect(height(after)).toBeCloseTo((height(before) * size.depth) / size.height);
  expect(after.min.y).toBeCloseTo(before.min.y);
});
