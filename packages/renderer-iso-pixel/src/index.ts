/** The `iso-pixel` renderer: voxel models, palette colours, big outlined pixels, and cables. */
import { getSkin, type MapNode, type Renderer, type Theme } from "@infrastructuremap/core";
import { createThreeRenderer, type ThreeDrawing, type ThreeRendererOptions } from "@infrastructuremap/renderer-three-base";
import { Group, Mesh, MeshBasicMaterial } from "three";
import { cable } from "./cables.ts";
import { createIconPainter } from "./icons.ts";
import { createOutlinePass } from "./outline.ts";
import { darker, hexOf, pick } from "./themes.ts";
import { type FaceColours, type Skin, voxelGeometry, type VoxelSkin } from "./voxels.ts";

export { gameboy, pico8 } from "./themes.ts";
export { voxSkin } from "./vox.ts";
export type { Skin, VoxelSkin } from "./voxels.ts";

/** CSS px per rendered pixel: the internal resolution is the view's size divided by this. */
const PIXEL_SIZE = 2;

/** The palette name a role of a node is drawn in. */
const roleColour = (theme: Theme, { type, colors }: MapNode, role: string): string => {
  const { roles } = theme;
  return pick(theme, colors?.[role], roles[`${type}.${role}`] ?? roles[role] ?? roles[`${type}.body`] ?? roles.body!);
};

/** A solid box of the node's size; without a theme colour for its type, one that is stable per type. */
const boxSkin = ({ type, size }: MapNode, { roles, boxes }: Theme): { model: VoxelSkin; fallback: string } => {
  let hash = 0;
  for (const char of type) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const row = "b".repeat(size.width);
  const layer = Array.from({ length: size.depth }, () => row);
  return {
    model: { colours: { b: "body" }, layers: Array.from({ length: size.height }, () => layer) },
    fallback: roles[`${type}.body`] ?? boxes[hash % boxes.length]!,
  };
};

const faceColours = (theme: Theme, name: string): FaceColours => {
  const front = darker(theme, name);
  return { top: hexOf(theme, name), front: hexOf(theme, front), side: hexOf(theme, darker(theme, front)) };
};

/** The block of a collapsed container: its platform's pattern, as thick as the block is tall. */
const stacked = ({ colours, layers }: VoxelSkin, height: number): VoxelSkin => ({
  colours,
  layers: Array.from({ length: height }, () => layers[0]!),
});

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
        const found = getSkin("iso-pixel", node.type) as Skin | undefined;
        const collapsed = node.childCount !== undefined;
        const isContainer = collapsed || platforms.has(node.id);
        // A container is sized by its contents, which a fixed voxel model can't follow.
        let skin = typeof found === "function" ? found(node.size) : isContainer ? undefined : found;
        if (skin && collapsed) skin = stacked(skin, node.size.height);
        const box = skin ? undefined : boxSkin(node, theme);
        const model = skin ?? box!.model;
        const geometry = voxelGeometry(model, (key) => {
          const role = model.colours[key]!;
          const name = box ? pick(theme, node.colors?.[role], box.fallback) : roleColour(theme, node, role);
          return faceColours(theme, name);
        });
        const mesh = new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true }));
        mesh.position.set(node.position.x, node.position.z, node.position.y);
        mesh.userData.ref = { kind: "node", id: node.id };
        for (const icon of node.icons ?? []) {
          const painted = icons.mesh(node, model, icon, isContainer, theme, redraw);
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

export const createIsoPixelRenderer = (options?: ThreeRendererOptions): Renderer =>
  createThreeRenderer(createIsoPixelDrawing(), options);
