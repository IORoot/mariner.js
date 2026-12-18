import { type InfraMap, type MapNode, registerEntities, registerIcons, setIconUrlLoading } from "@infrastructuremap/core";
import { Color, type Mesh, type MeshBasicMaterial } from "three";
import { expect, test, vi } from "vitest";
import { pixelate } from "../src/icons.ts";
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
});

test("paints icons on the model's surface at a slot or face, skipping blocked URLs with a warning", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  registerIcons({ logo: "<svg/>" });
  setIconUrlLoading(false);
  registerEntities({
    types: {
      kiosk: {
        size: { width: 4, depth: 2, height: 2 },
        colourRoles: ["body"],
        iconSlots: [{ name: "screen", face: "front", u: 1, v: 0, width: 2, height: 1 }],
      },
    },
    // The front row has a gap at x = 1, so the screen is set back there.
    skins: { "iso-pixel": { kiosk: { colours: { b: "body" }, layers: [["bbbb", "b.bb"], ["bbbb", "bbbb"]] } } },
  });
  const kiosk: MapNode = {
    ...node("k", "kiosk"),
    position: { x: 10, y: 20, z: 0 },
    size: { width: 4, depth: 2, height: 2 },
    icons: [
      { source: "logo", on: "screen" },
      { source: "logo", on: "left", crisp: true },
      { source: "https://example.com/x.svg", on: "top" },
    ],
  };

  const [model] = createIsoPixelDrawing().build({ version: 1, nodes: [kiosk], links: [] }, pico8).children;

  // Children of the model, so they turn and move with it; positions are from its corner, in three.js axes.
  const extents = (model!.children as Mesh[]).map(({ geometry }) => {
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox!;
    return [...min.toArray(), ...max.toArray()].map((n) => Math.round(n * 10) / 10 + 0);
  });
  expect(extents).toEqual([
    [1, 0, 1, 3, 1, 2],
    [0, 0, 0, 0, 2, 2],
  ]);
  expect(warn).toHaveBeenCalledWith(expect.stringContaining("turned off"));
  setIconUrlLoading(true);
  warn.mockRestore();
});

test("pixelates an icon to one palette colour per voxel, leaving mostly empty voxels clear", () => {
  // Two texels of 2x2 samples each: the first mostly near-red, the second mostly transparent.
  const samples = [
    [250, 10, 70, 255], [250, 10, 70, 255], [0, 0, 0, 0], [0, 0, 0, 0],
    [0, 0, 0, 255], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0],
  ];
  const rgba = Uint8ClampedArray.from(samples.flat());

  expect([...pixelate(rgba, 2, 1, 2, ["#000000", "#ff004d"])]).toEqual([255, 0, 77, 255, 0, 0, 0, 0]);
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
