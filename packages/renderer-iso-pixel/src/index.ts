/** The `iso-pixel` renderer: voxel models, palette colours, big outlined pixels, and cables. */
import { getSkin, type MapNode, type Renderer, type Theme } from "@infrastructuremap/core";
import { createThreeRenderer, type ThreeDrawing } from "@infrastructuremap/renderer-three-base";
import { Group, Mesh, MeshBasicMaterial } from "three";
import { cable } from "./cables.ts";
import { createIconPainter } from "./icons.ts";
import { createOutlinePass } from "./outline.ts";
import { type FaceColours, voxelGeometry, type VoxelSkin } from "./voxels.ts";

export { voxSkin } from "./vox.ts";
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

/** Palette name for each colour role a skin can use; any other role is drawn as `body`. */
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

/** How iso-pixel draws a Map, separate from the canvas so it can run without WebGL. */
export const createIsoPixelDrawing = (): ThreeDrawing => {
  let outline: ReturnType<typeof createOutlinePass> | undefined;
  const icons = createIconPainter();

  return {
    pixelSize: PIXEL_SIZE,

    settled: icons.settled,

    build(map, theme, redraw = () => {}) {
      icons.reset();
      const group = new Group();
      const platforms = new Set(map.nodes.map((node) => node.parent));
      for (const node of map.nodes) {
        // A platform is sized by its contents, which a fixed voxel model can't follow.
        const skin = platforms.has(node.id) ? undefined : (getSkin("iso-pixel", node.type) as VoxelSkin | undefined);
        // A skin names colour roles; the box names a palette colour directly.
        const model = skin ?? boxSkin(node);
        const geometry = voxelGeometry(model, (key) => {
          const name = model.colours[key]!;
          return faceColours(theme, skin ? (ROLES[name] ?? ROLES.body!) : name);
        });
        const mesh = new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true }));
        mesh.position.set(node.position.x, node.position.z, node.position.y);
        mesh.userData.ref = { kind: "node", id: node.id };
        for (const icon of node.icons ?? []) {
          const painted = icons.mesh(node, model, icon, platforms.has(node.id), theme, redraw);
          if (painted) mesh.add(painted);
        }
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

export const createIsoPixelRenderer = (): Renderer => createThreeRenderer(createIsoPixelDrawing());
