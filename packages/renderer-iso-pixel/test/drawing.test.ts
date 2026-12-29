import {
  extendTheme,
  type MarinerMap,
  type MapNode,
  registerEntities,
  registerIcons,
  setIconUrlLoading,
  type Size,
  type Theme,
} from "@mariner/core";
import { basicEntities, flatShapeNames } from "@mariner/entities-basic";
import { createIsoLowpolyDrawing, glbSkin, navy } from "@mariner/renderer-iso-lowpoly";
import { Box3, Color, type Mesh, type MeshBasicMaterial, type MeshStandardMaterial, type Object3D } from "three";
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
  const map: MarinerMap = {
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
  const platform = { ...node("p", "region"), size: { width: 6, depth: 6, height: 1 }, platformRadius: 0 };
  const nested = { ...map, nodes: [platform, { ...node("a", "server"), parent: "p" }], links: [] };
  expect(extent(createIsoPixelDrawing().build(nested, pico8).children[0]!.children[0] as Mesh)).toEqual([5, 1, 1]);
  // Collapsed, it is a solid block in the same pattern.
  const block = { ...platform, size: { width: 4, depth: 4, height: 3 }, childCount: 1 };
  expect(extent(createIsoPixelDrawing().build({ ...nested, nodes: [block] }, pico8).children[0] as Mesh)).toEqual([
    3, 3, 1,
  ]);

  // iso-lowpoly draws the same Maps: same places, same pickable refs, colours as written, cables flat.
  const lowpoly = (shown: MarinerMap) =>
    createIsoLowpolyDrawing()
      .build(shown, navy)
      .children.filter((object) => object.userData.ref);
  const bounds = (object: Object3D) => {
    const { min, max } = new Box3().setFromObject(object);
    return [...min.toArray(), ...max.toArray()].map((n) => Math.round(n * 1000) / 1000 + 0);
  };
  const painted = (object: Object3D) =>
    `#${(object as Mesh<never, MeshStandardMaterial>).material.color.getHexString()}`;
  const written = { ...map, nodes: [{ ...node("a", "server"), colors: { body: "#123456" } }, node("b", "mystery")] };
  const [a, b, link] = lowpoly(written);
  expect([a, b, link].map((object) => object!.userData.ref.id)).toEqual(["a", "b", "a-b"]);
  expect(painted(a!)).toBe("#123456");
  expect(painted(link!.children[0]!)).toBe("#fe0150");
  const [left, floor, back, right, top, front] = bounds(a!);
  expect([floor, top]).toEqual([0, 2]);
  expect(Math.min(left!, back!)).toBeGreaterThanOrEqual(0);
  expect(Math.max(right!, front!)).toBeLessThanOrEqual(2);
  // Cables lie flat on the floor: the outer edge and centre line sit a few hundredths up.
  expect(bounds(link!)[1]).toBeGreaterThanOrEqual(0);
  expect(bounds(link!)[4]).toBeLessThanOrEqual(0.05);
  // A platform, open or collapsed, fills its own footprint and height; edging may stand a little proud of it.
  for (const shown of [platform, block]) {
    const [drawnPlatform] = lowpoly({ ...nested, nodes: [shown] });
    const [x0, y0, z0, x1, y1, z1] = bounds(drawnPlatform!);
    expect(y0).toBe(0);
    expect(y1).toBeGreaterThanOrEqual(shown.size.height);
    expect(y1).toBeLessThan(shown.size.height + 0.5);
    expect(Math.min(x0!, z0!)).toBeGreaterThanOrEqual(0);
    expect(Math.max(x1!, z1!)).toBeLessThanOrEqual(shown.size.width);
  }
});

test("paints icons on each renderer's model surface at a slot or face, skipping blocked URLs with a warning", () => {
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
    skins: {
      "iso-pixel": {
        kiosk: {
          colours: { b: "body" },
          layers: [
            ["bbbb", "b.bb"],
            ["bbbb", "bbbb"],
          ],
        },
      },
    },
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

  // iso-lowpoly puts the same slot and face on its own model's surface (this box stands 0.1 in from its footprint).
  warn.mockClear();
  const [box] = createIsoLowpolyDrawing().build({ version: 1, nodes: [kiosk], links: [] }, navy).children;
  box!.updateWorldMatrix(false, true);
  const decals = box!.children.map((decal) => {
    const { min, max } = new Box3().setFromObject(decal);
    return [...min.sub(box!.position).toArray(), ...max.sub(box!.position).toArray()].map(
      (n) => Math.round(n * 100) / 100 + 0,
    );
  });
  expect(decals).toEqual([
    [1, 0, 1.92, 3, 1, 1.92],
    [0.08, 0, 0, 0.08, 2, 2],
  ]);
  expect(warn).toHaveBeenCalledWith(expect.stringContaining("turned off"));
  setIconUrlLoading(true);
  warn.mockRestore();
});

test("pixelates an icon to one palette colour per voxel, leaving mostly empty voxels clear", () => {
  // Two texels of 2x2 samples each: the first mostly near-red, the second mostly transparent.
  const samples = [
    [250, 10, 70, 255],
    [250, 10, 70, 255],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 255],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ];
  const rgba = Uint8ClampedArray.from(samples.flat());

  expect([...pixelate(rgba, 2, 1, 2, ["#000000", "#ff004d"])]).toEqual([255, 0, 77, 255, 0, 0, 0, 0]);
});

/** The colour of each node's top face, and of the first link. */
const colours = (map: MarinerMap, theme: Theme) => {
  const drawn = createIsoPixelDrawing().build(map, theme).children;
  return drawn.map((object) => {
    if (object.userData.ref.kind === "link") {
      return `#${(object.children[0] as Mesh<never, MeshBasicMaterial>).material.color.getHexString()}`;
    }
    const { geometry } = object as Mesh;
    const normals = geometry.getAttribute("position");
    const colour = geometry.getAttribute("color");
    // The highest vertex belongs to a top face, which is listed last for each voxel.
    let top = 0;
    for (let i = 0; i < normals.count; i++) if (normals.getY(i) >= normals.getY(top)) top = i;
    return `#${new Color(colour.getX(top), colour.getY(top), colour.getZ(top)).getHexString()}`;
  });
};

test("colours come from the theme's palette and role mappings, unless the node says otherwise", () => {
  registerEntities({ skins: { "iso-pixel": { database: { colours: { b: "body" }, layers: [["b"]] } } } });
  const map = (color: string, colors?: MapNode["colors"]): MarinerMap => ({
    version: 1,
    nodes: [{ ...node("db", "database"), ...(colors && { colors }) }, node("v", "vpc"), node("r", "region")],
    links: [
      {
        id: "a",
        from: "db",
        to: "v",
        style: "solid",
        arrows: "none",
        color,
        path: [
          { x: 0, y: 0, z: 0 },
          { x: 4, y: 0, z: 0 },
        ],
      },
    ],
  });
  const { blue, red, green, white } = pico8.palette;

  // Types are told apart by the theme: `database.body`, and each kind of container.
  const [db, vpc, region] = colours(map("red"), pico8);
  expect(db).toBe(blue);
  expect(vpc).not.toBe(region);

  // Per node: a palette name, or a hex value snapped to the nearest entry, as for links.
  expect(colours(map("#fe0150", { body: "green" }), pico8)).toEqual([green, vpc, region, red]);
  expect(colours(map("nonsense", { body: "#fe0150" }), pico8)).toEqual([red, vpc, region, white]);
  expect(colours(map("#123456", { body: "#fe0150" }), extendTheme(pico8, { name: "free", anyColour: true }))).toEqual([
    "#fe0150",
    vpc,
    region,
    "#123456",
  ]);

  // A type's own colours come before the theme's and after the node's, snapped like any other hex.
  registerEntities({
    types: {
      "own-red": { size: { width: 2, depth: 2, height: 2 }, colourRoles: ["body"], colours: { body: "#f01050" } },
    },
    skins: { "iso-pixel": { "own-red": { colours: { b: "body" }, layers: [["b"]] } } },
  });
  const own: MarinerMap = {
    version: 1,
    nodes: [node("a", "own-red"), { ...node("b", "own-red"), colors: { body: "green" } }],
    links: [],
  };
  expect(colours(own, pico8)).toEqual([red, green]);
  const lowpoly = createIsoLowpolyDrawing().build(own, navy).children as Mesh<never, MeshStandardMaterial>[];
  expect(lowpoly.slice(0, 2).map(({ material }) => `#${material.color.getHexString()}`)).toEqual([
    "#f01050",
    navy.palette.green,
  ]);

  // A theme of one's own overrides single palette entries and role mappings.
  const mine = extendTheme(pico8, {
    name: "mine",
    palette: { blue: "#0000ff", teal: "#008080" },
    roles: { "vpc.body": "teal" },
  });
  expect(colours(map("blue"), mine)).toEqual(["#0000ff", "#008080", region, "#0000ff"]);

  // A hex colour outside a palette-bound theme snaps to one of its own entries.
  const sixteen = new Set(Object.values(pico8.palette));
  for (const colour of colours(map("red", { body: "#fe0150" }), pico8)) expect(sixteen).toContain(colour);
});

/** A MagicaVoxel file holding one model. Its axes: x right, y away from the front, z up. */
const vox = (
  size: readonly [number, number, number],
  voxels: readonly (readonly [number, number, number, number])[],
) => {
  const int = (n: number) => [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255];
  const text = (s: string) => [...s].map((c) => c.charCodeAt(0));
  const chunk = (id: string, content: number[], children: number[] = []) => [
    ...text(id),
    ...int(content.length),
    ...int(children.length),
    ...content,
    ...children,
  ];
  const body = [...chunk("SIZE", size.flatMap(int)), ...chunk("XYZI", [...int(voxels.length), ...voxels.flat()])];
  return new Uint8Array([...text("VOX "), ...int(150), ...chunk("MAIN", [], body)]);
};

test("reads a .vox file as a skin, its palette slots becoming colour roles", () => {
  // Front left in slot 1; back right in slot 7; on top of the front left, slot 7.
  const file = vox(
    [2, 3, 2],
    [
      [0, 0, 0, 1],
      [1, 2, 0, 7],
      [0, 0, 1, 7],
    ],
  );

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

/** A binary glTF holding one box per part, from the origin to (2, 4, 2), each with its own named material. */
const glb = (parts: readonly { name: string; material: string }[]) => {
  const corners = [0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [i & 1 ? 2 : 0, i & 2 ? 4 : 0, i & 4 ? 2 : 0]);
  const binary = new Uint8Array(new Float32Array(corners).buffer);
  const json = JSON.stringify({
    asset: { version: "2.0" },
    scene: 0,
    scenes: [{ nodes: parts.map((_, i) => i) }],
    nodes: parts.map(({ name }, i) => ({ name, mesh: i })),
    meshes: parts.map((_, i) => ({ primitives: [{ attributes: { POSITION: 0 }, material: i }] })),
    materials: parts.map(({ material }) => ({
      name: material,
      pbrMetallicRoughness: { baseColorFactor: [0, 0, 0, 1] },
    })),
    accessors: [{ bufferView: 0, componentType: 5126, count: 8, type: "VEC3", min: [0, 0, 0], max: [2, 4, 2] }],
    bufferViews: [{ buffer: 0, byteLength: binary.length }],
    buffers: [{ byteLength: binary.length }],
  });
  const text = new TextEncoder().encode(json.padEnd(Math.ceil(json.length / 4) * 4));
  const words = (...n: number[]) => new Uint8Array(new Uint32Array(n).buffer);
  // Header ("glTF", version, length), then the JSON and BIN chunks.
  const length = 12 + 8 + text.length + 8 + binary.length;
  const file = [words(0x46546c67, 2, length, text.length, 0x4e4f534a), text, words(binary.length, 0x004e4942), binary];
  return new Uint8Array(file.flatMap((bytes) => [...bytes]));
};

test("draws a .glb skin fitted to the node, its role-named materials coloured by theme and node", async () => {
  const file = glb([
    { name: "led:status", material: "light" },
    { name: "case", material: "body" },
    { name: "trim", material: "chrome" },
  ]);
  registerEntities({
    types: { pillar: { size: { width: 4, depth: 4, height: 2 }, colourRoles: ["body", "light"] } },
    skins: { "iso-lowpoly": { pillar: await glbSkin(file) } },
  });
  const pillar = (id: string, colors?: MapNode["colors"]): MapNode => ({
    ...node(id, "pillar"),
    size: { width: 4, depth: 4, height: 2 },
    position: { x: 10, y: 20, z: 0 },
    ...(colors && { colors }),
  });

  const [themed, own] = createIsoLowpolyDrawing().build(
    { version: 1, nodes: [pillar("a"), pillar("b", { body: "#123456" })], links: [] },
    navy,
  ).children;

  // Scaled evenly until the height is reached, standing in the middle of the footprint.
  const { min, max } = new Box3().setFromObject(themed!);
  expect([...min.toArray(), ...max.toArray()].map((n) => Math.round(n * 1000) / 1000)).toEqual([
    11.5, 0, 21.5, 12.5, 2, 22.5,
  ]);
  const painted = (model: Object3D, part: string) =>
    `#${(model.getObjectByName(part) as Mesh<never, MeshStandardMaterial>).material.color.getHexString()}`;
  const parts = ["led:status", "case", "trim"];
  expect(parts.map((part) => painted(themed!, part))).toEqual([navy.palette.green, navy.palette.grey, "#000000"]);
  expect(parts.map((part) => painted(own!, part))).toEqual([navy.palette.green, "#123456", "#000000"]);
  expect(themed!.userData.ref).toEqual({ kind: "node", id: "a" });
  await expect(glbSkin(new Uint8Array([1, 2, 3, 4]))).rejects.toThrow("Not a .glb file");
});

// Last, as the tests before it are of types they register themselves.
test("a flat shape, with its words, fills the box it is given, however small or long, and is always as high", () => {
  registerEntities(basicEntities);
  for (const type of flatShapeNames) {
    const { size, flat } = basicEntities.types![type]!;
    for (const [width, depth] of [
      [size.width, size.depth],
      [2, 2],
      [40, 9],
    ] as const) {
      const box = { width, depth, height: 2 };
      const name = `${type} ${width}x${depth}`;
      const map = { version: 1 as const, nodes: [{ ...node("f", type), size: box }], links: [] };
      for (const drawn of [
        createIsoPixelDrawing().build(map, pico8).children[0]!,
        createIsoLowpolyDrawing().build(map, navy).children[0]!,
      ]) {
        const { min, max } = new Box3().setFromObject(drawn);
        expect(Math.min(min.x, min.y, min.z), name).toBeGreaterThan(-0.001);
        expect(Math.max(max.x - width, max.y - 2, max.z - depth), name).toBeLessThan(0.001);
        // One brace leaves the rest of its box to the words.
        const across = type.startsWith("flat-curly-brace") ? 1 : (max.x - min.x) / width;
        expect(Math.min(across, (max.z - min.z) / depth), name).toBeGreaterThan(0.9);
      }
      const { words } = flat!(box);
      if (!words) continue;
      expect(Math.min(words.x, words.y, words.width, words.depth), `${name}'s words`).toBeGreaterThanOrEqual(0);
      expect(words.x + words.width, `${name}'s words`).toBeLessThanOrEqual(width);
      expect(words.y + words.depth, `${name}'s words`).toBeLessThanOrEqual(depth);
    }
  }
});
