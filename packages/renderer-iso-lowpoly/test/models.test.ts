import { type EntityType, registerEntities, type Size } from "@mariner/core";
import { basicEntities, primitiveNames } from "@mariner/entities-basic";
import { catalogue } from "@mariner/entities-catalogue";
import { sharedDrawing } from "@mariner/renderer-three-base";
import { Box3, type Object3D } from "three";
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

  // Every starter type is covered: by a skin, as a plain shape, as words, or as a platform, tiles and border, even when empty.
  for (const [name, { size }] of Object.entries(basicEntities.types!)) {
    if (name in skins) continue;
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
    // In the platform's holder, the slab: its floor of tiles, then a strip of border along each side.
    expect(drawn!.children[0]!.children.length, name).toBe(5);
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
});
