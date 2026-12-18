/** The `iso-pixel` renderer: voxel models, palette colours, big outlined pixels, and cables. */
import type { MapNode, Renderer, Theme } from "@infrastructuremap/core";
import { createThreeRenderer, type ThreeDrawing, type ThreeRendererOptions } from "@infrastructuremap/renderer-three-base";
import { Group, Mesh, MeshBasicMaterial } from "three";
import { cable } from "./cables.ts";
import { createOutlinePass } from "./outline.ts";
import { type FaceColours, voxelGeometry, type VoxelSkin } from "./voxels.ts";

export type { VoxelSkin } from "./voxels.ts";

/** CSS px per rendered pixel: the internal resolution is the view's size divided by this. */
const PIXEL_SIZE = 2;

export const pico8: Theme = {
  name: "pico8",
  background: "#1d2b53",
  outline: "#000000",
  palette: {
    black: "#000000",
    "dark-blue": "#1d2b53",
    "dark-purple": "#7e2553",
    "dark-green": "#008751",
    brown: "#ab5236",
    "dark-grey": "#5f574f",
    grey: "#c2c3c7",
    white: "#fff1e8",
    red: "#ff004d",
    orange: "#ffa300",
    yellow: "#ffec27",
    green: "#00e436",
    blue: "#29adff",
    lavender: "#83769c",
    pink: "#ff77a8",
    peach: "#ffccaa",
  },
  shades: {
    "dark-blue": "black",
    "dark-purple": "black",
    "dark-green": "dark-grey",
    brown: "dark-purple",
    "dark-grey": "dark-blue",
    grey: "lavender",
    white: "grey",
    red: "dark-purple",
    orange: "brown",
    yellow: "orange",
    green: "dark-green",
    blue: "lavender",
    lavender: "dark-grey",
    pink: "dark-purple",
    peach: "pink",
  },
};

/** Palette name for each colour role a skin can use. */
const ROLES: Readonly<Record<string, string>> = { body: "grey", accent: "dark-grey", light: "green" };

/** Box colours for entity types without a skin. */
const BOX_COLOURS = ["blue", "green", "orange", "pink", "yellow"];

/** A solid box of the node's size, in a colour that is stable per entity type. */
const boxSkin = ({ type, size }: MapNode): VoxelSkin => {
  let hash = 0;
  for (const char of type) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const row = "b".repeat(size.width);
  const layer = Array.from({ length: size.depth }, () => row);
  return { colours: { b: BOX_COLOURS[hash % BOX_COLOURS.length]! }, layers: Array.from({ length: size.height }, () => layer) };
};

const faceColours = ({ palette, shades }: Theme, name: string): FaceColours => {
  const darker = (of: string) => shades[of] ?? of;
  const colour = (of: string) => palette[of]!;
  return { top: colour(name), front: colour(darker(name)), side: colour(darker(darker(name))) };
};

export interface IsoPixelOptions extends ThreeRendererOptions {
  /** Voxel skins by entity type name. A type without one is drawn as a box. */
  readonly skins?: Readonly<Record<string, VoxelSkin>>;
}

/** How iso-pixel draws a Map, separate from the canvas so it can run without WebGL. */
export const createIsoPixelDrawing = ({ skins = {} }: IsoPixelOptions = {}): ThreeDrawing => {
  let outline: ReturnType<typeof createOutlinePass> | undefined;

  return {
    pixelSize: PIXEL_SIZE,

    build(map, theme) {
      const group = new Group();
      for (const node of map.nodes) {
        const skin = Object.hasOwn(skins, node.type) ? skins[node.type]! : undefined;
        // A skin names colour roles; the box names a palette colour directly.
        const model = skin ?? boxSkin(node);
        const geometry = voxelGeometry(model, (key) => {
          const name = model.colours[key]!;
          return faceColours(theme, skin ? ROLES[name]! : name);
        });
        const mesh = new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true }));
        mesh.position.set(node.position.x, node.position.z, node.position.y);
        mesh.userData.ref = { kind: "node", id: node.id };
        group.add(mesh);
      }
      for (const link of map.links) group.add(cable(link, theme));
      return group;
    },

    render(gl, scene, camera, frame) {
      outline ??= createOutlinePass();
      outline.render(gl, scene, camera, frame);
    },

    dispose() {
      outline?.dispose();
      outline = undefined;
    },
  };
};

export const createIsoPixelRenderer = (options?: IsoPixelOptions): Renderer =>
  createThreeRenderer(createIsoPixelDrawing(options), options);
