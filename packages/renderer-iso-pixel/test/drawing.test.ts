import type { InfraMap, MapNode } from "@infrastructuremap/core";
import { Color, type Mesh, type MeshBasicMaterial } from "three";
import { expect, test } from "vitest";
import { createIsoPixelDrawing, pico8 } from "../src/index.ts";

const node = (id: string, type: string): MapNode => ({
  id,
  type,
  position: { x: 0, y: 0, z: 0 },
  size: { width: 2, depth: 2, height: 2 },
});

test("draws a node from its voxel skin, or as a box without one, using only palette colours", () => {
  const skin = { colours: { r: "light" }, layers: [["r"]] };
  const map: InfraMap = {
    version: 1,
    nodes: [node("a", "server"), node("b", "mystery")],
    links: [
      {
        id: "a-b",
        from: "a",
        to: "b",
        style: "solid",
        arrows: "none",
        color: "#fe0150",
        path: [
          { x: 2, y: 1, z: 0 },
          { x: 6, y: 1, z: 0 },
        ],
      },
    ],
  };

  const drawn = createIsoPixelDrawing({ skins: { server: skin } }).build(map, pico8).children;
  const meshes = drawn.slice(0, 2) as Mesh[];
  const cable = drawn[2]!.children[0] as Mesh<never, MeshBasicMaterial>;
  // A link's hex colour snaps to the palette.
  expect(`#${cable.material.color.getHexString()}`).toBe(pico8.palette.red);

  const extent = (mesh: Mesh) => {
    mesh.geometry.computeBoundingBox();
    return mesh.geometry.boundingBox!.max.toArray();
  };
  expect(meshes.map(extent)).toEqual([
    [1, 1, 1],
    [2, 2, 2],
  ]);

  const palette = new Set(Object.values(pico8.palette).map((hex) => new Color(hex).getHexString()));
  for (const mesh of meshes) {
    const colours = mesh.geometry.getAttribute("color");
    for (let i = 0; i < colours.count; i++) {
      expect(palette).toContain(new Color(colours.getX(i), colours.getY(i), colours.getZ(i)).getHexString());
    }
  }
  expect(Object.values(pico8.palette)).toContain(pico8.background);
});
