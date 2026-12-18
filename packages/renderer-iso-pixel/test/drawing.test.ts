import { type InfraMap, type MapNode, registerEntities, type Size } from "@infrastructuremap/core";
import { Color, type Mesh, type MeshBasicMaterial } from "three";
import { expect, test } from "vitest";
import { createIsoPixelDrawing, pico8, voxSkin } from "../src/index.ts";

const node = (id: string, type: string): MapNode => ({
  id,
  type,
  position: { x: 0, y: 0, z: 0 },
  size: { width: 2, depth: 2, height: 2 },
});

test("draws a node from its voxel skin, or as a box without one, using only palette colours", () => {
  registerEntities({ skins: { "iso-pixel": { server: { colours: { r: "light" }, layers: [["r"]] } } } });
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

  const drawn = createIsoPixelDrawing().build(map, pico8).children;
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

  // A platform follows its contents' size, so only a skin that is a function of size can draw one.
  const slab = ({ width }: Size) => ({ colours: { b: "body" }, layers: [["b".repeat(width - 1)]] });
  registerEntities({ skins: { "iso-pixel": { region: slab } } });
  const platform = { ...node("p", "region"), size: { width: 6, depth: 6, height: 1 } };
  const nested = { ...map, nodes: [platform, { ...node("a", "server"), parent: "p" }], links: [] };
  expect(extent(createIsoPixelDrawing().build(nested, pico8).children[0] as Mesh)).toEqual([5, 1, 1]);
});

/** A MagicaVoxel file holding one model. Its axes: x right, y away from the front, z up. */
const vox = (size: readonly [number, number, number], voxels: readonly (readonly [number, number, number, number])[]) => {
  const int = (n: number) => [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255];
  const text = (s: string) => [...s].map((c) => c.charCodeAt(0));
  const chunk = (id: string, content: number[], children: number[] = []) =>
    [...text(id), ...int(content.length), ...int(children.length), ...content, ...children];
  const body = [...chunk("SIZE", size.flatMap(int)), ...chunk("XYZI", [...int(voxels.length), ...voxels.flat()])];
  return new Uint8Array([...text("VOX "), ...int(150), ...chunk("MAIN", [], body)]);
};

test("reads a .vox file as a skin, its palette slots becoming colour roles", () => {
  // Front left in slot 1; back right in slot 7; on top of the front left, slot 7.
  const file = vox([2, 3, 2], [[0, 0, 0, 1], [1, 2, 0, 7], [0, 0, 1, 7]]);

  const { colours, layers } = voxSkin(file, { 1: "body", 7: "light" });

  expect(layers.map((layer) => layer.map((row) => [...row].map((key) => colours[key] ?? key)))).toEqual([
    [
      [".", "light"],
      [".", "."],
      ["body", "."],
    ],
    [
      [".", "."],
      [".", "."],
      ["light", "."],
    ],
  ]);
  expect(() => voxSkin(file, { 1: "body" })).toThrow("palette slot 7");
  expect(() => voxSkin(new Uint8Array([1, 2, 3, 4]), {})).toThrow("Not a .vox file");
});
