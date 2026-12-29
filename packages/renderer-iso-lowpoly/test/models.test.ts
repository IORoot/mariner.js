import { type EntityType, registerEntities, type Size } from "@mariner/core";
import { basicEntities, flatShapeNames, primitiveNames } from "@mariner/entities-basic";
import { catalogue } from "@mariner/entities-catalogue";
import { sharedDrawing } from "@mariner/renderer-three-base";
import { Box3, type InstancedMesh, type Mesh, type Object3D } from "three";
import { expect, test } from "vitest";
import { createIsoLowpolyDrawing, type LowpolySkin, lowpolyModels, navy } from "../src/index.ts";

const partsOf = (model: Object3D) => {
  const parts: Object3D[] = [];
  model.traverse((object) => void (object.name.includes(":") && parts.push(object)));
  return parts;
};

test("every built-in model fills its entity's footprint and height, with named parts the drawing animates", () => {
  registerEntities(basicEntities);
  registerEntities(lowpolyModels);
  const skins = lowpolyModels.skins!["iso-lowpoly"] as Record<string, LowpolySkin>;
  expect(Object.keys(skins)).toEqual(expect.arrayContaining(["server", "database", "router", "firewall", "cloud"]));

  // Every starter type is covered: by a skin, as a plain or flat shape, as words, or as a platform, tiles and border, even when empty.
  for (const [name, { size }] of Object.entries(basicEntities.types!)) {
    if (name in skins) continue;
    // The pixel renderer's tests hold these to their boxes, in both.
    if (flatShapeNames.includes(name)) continue;
    const node = { id: name, type: name, position: { x: 0, y: 0, z: 0 }, size: size as Size };
    const { children } = createIsoLowpolyDrawing().build({ version: 1, nodes: [node], links: [] }, navy);
    if (name === "text") {
      // Left to the shared base, which draws its words.
      expect(children.some((child) => child.userData.ref)).toBe(false);
      continue;
    }
    const [drawn] = children;
    if (primitiveNames.includes(name)) {
      const { min, max } = new Box3().setFromObject(drawn!);
      // A plain shape fills the box it is given.
      [min.x, min.y, min.z].forEach((at) => {
        expect(at, name).toBeCloseTo(0, 1);
      });
      [max.x, max.y, max.z].forEach((at, i) => {
        expect(at, name).toBeCloseTo([size.width, size.height, size.depth][i]!, 1);
      });
      continue;
    }
    // In the platform's holder, the slab: a strip of border along each side, the floor of tiles, and those in its corners.
    const floor = drawn!.children[0]!.children;
    expect(floor.length, name).toBe(6);
    // Only the 4 corner tiles are merged to be bent. Bending them all froze the browser on a large platform.
    const tiles = floor.find((part): part is InstancedMesh => (part as InstancedMesh).isInstancedMesh)!;
    const { width, depth } = node.size;
    expect(tiles.count, name).toBe(Math.round(width / 3) * Math.round(depth / 3) - 4);
    const { min, max } = new Box3().setFromObject(drawn!);
    expect(Math.min(min.x, min.z), name).toBeGreaterThanOrEqual(-0.01);
    expect(Math.max(max.x / node.size.width, max.z / node.size.depth), name).toBeLessThanOrEqual(1.01);
  }
  expect(Object.keys(skins)).toHaveLength(43);

  const products = Object.values(catalogue).flatMap((pack) => {
    registerEntities(pack);
    return Object.entries(pack.types!).filter(([, type]) => !type.platform);
  });
  const starters = Object.keys(skins).map((name): [string, EntityType] => [name, basicEntities.types![name]!]);
  for (const [name, { size }] of [...starters, ...products]) {
    if (!(name in skins)) expect(sharedDrawing(name), name).toBeDefined();
    const node = { id: name, type: name, position: { x: 0, y: 0, z: 0 }, size };
    const [model] = createIsoLowpolyDrawing().build({ version: 1, nodes: [node], links: [] }, navy).children as [
      Object3D,
    ];
    const { min, max } = new Box3().setFromObject(model);
    const limit = [size.width, size.height, size.depth];
    for (const [axis, key] of (["x", "y", "z"] as const).entries()) {
      expect(min[key], `${name} ${key}`).toBeGreaterThanOrEqual(-0.01);
      expect(max[key], `${name} ${key}`).toBeLessThanOrEqual(limit[axis]! + 0.01);
      expect(max[key] - min[key], `${name} ${key}`).toBeGreaterThan(limit[axis]! * 0.7);
    }

    const parts = partsOf(model);
    expect(parts.length, name).toBeGreaterThan(0);
    for (const part of parts) expect(part.name, name).toMatch(/^(led|fan|dish|screen|bob|slide|throb|sweep):\w+$/);
    expect(parts.filter((part) => part.userData.animate).length, name).toBe(parts.length);
  }
  // Under 1 s when the machine is free, but it needn't be: slow is not wrong.
}, 30_000);

test("a Platform's bent corners are reused until its shape changes, wherever it stands", () => {
  registerEntities(basicEntities);
  const drawing = createIsoLowpolyDrawing();
  const geometries = (x: number, width: number) => {
    const node = { id: "z", type: "zone", position: { x, y: 0, z: 0 }, size: { width, depth: 12, height: 1 } };
    const slab = drawing.build({ version: 1, nodes: [node], links: [] }, navy).children[0]!.children[0]!;
    return [slab, ...slab.children].map((part) => (part as Mesh).geometry);
  };
  const first = geometries(0, 12);
  geometries(5, 12).forEach((geometry, i) => {
    expect(geometry).toBe(first[i]);
  });
  const wider = geometries(0, 15);
  expect(wider[0]).not.toBe(first[0]);
  // Rounded for its own size, not the last one's.
  wider[0]!.computeBoundingBox();
  expect(wider[0]!.boundingBox!.max.x).toBeCloseTo(15);
});
