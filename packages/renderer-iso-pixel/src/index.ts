/** The `iso-pixel` renderer: voxel models, palette colours, big outlined pixels, and cables. */
import { getSkin, type MapLink, type MapNode, type Renderer, splitAlpha, type Theme } from "@mariner/core";
import {
  boxName,
  cable,
  emblem,
  emblemOf,
  paintedHeads,
  createThreeRenderer,
  isPlatform,
  platformSlab,
  createRecall,
  isWords,
  platformOverlaps,
  roleName,
  type ThreeDrawing,
  type ThreeRendererOptions,
  natural,
  scaled,
  flatParts,
  turned,
  unturned,
} from "@mariner/renderer-three-base";
import { type BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, Vector4 } from "three";
import { createPixelIcons } from "./icons.ts";
import { createOutlinePass } from "./outline.ts";
import { contrasting, darker, hexOf, limitOf, pick } from "./themes.ts";
import { type FaceColours, type Skin, voxelGeometry, type VoxelSkin } from "./voxels.ts";

export { pico8 } from "./themes.ts";
/** The CSS hex a colour written in the Source is drawn in, else that of the palette's `fallback`. */
export const paintOf = (theme: Theme, written: string | undefined, fallback: string): string =>
  hexOf(theme, pick(theme, written, fallback));
/**
 * A connection's border for the outline pass: its colour in linear RGB, and how solid it is.
 * Absent when the Source sets neither, so the theme's own outline is drawn, solid.
 */
const borderOf = (link: MapLink, theme: Theme): Vector4 | undefined => {
  if (link.outline === "none") return new Vector4(0, 0, 0, 0);
  const { color, opacity } = link.outlineStyle ?? {};
  if (color === undefined && opacity === undefined) return undefined;
  const [written, own] = color === undefined ? [undefined, 1] : splitAlpha(color);
  const drawn = new Color(paintOf(theme, written, theme.outline));
  return new Vector4(drawn.r, drawn.g, drawn.b, opacity ?? own);
};
export { voxSkin } from "./vox.ts";
export type { Skin, VoxelSkin } from "./voxels.ts";

/** CSS px per rendered pixel: the internal resolution is the view's size divided by this. */
const PIXEL_SIZE = 2;

/** The palette name a role of a node is drawn in. */
const roleColour = (theme: Theme, { type, colors }: MapNode, role: string): string =>
  pick(theme, colors?.[role], roleName(theme, type, role, limitOf(theme)));

/** A solid box of the node's size, for a type without a voxel skin. */
const boxSkin = ({ type, size }: MapNode, theme: Theme): { model: VoxelSkin; fallback: string } => {
  const row = "b".repeat(size.width);
  const layer = Array.from({ length: size.depth }, () => row);
  return {
    model: { colours: { b: "body" }, layers: Array.from({ length: size.height }, () => layer) },
    fallback: boxName(theme, type, limitOf(theme)),
  };
};

/** How far a platform's grid lines go towards the next darker colour. */
const GRID_STRENGTH = 0.22;

/** Barely darker than `name`: a palette step would shout. */
const faint = (theme: Theme, name: string) =>
  `#${new Color(hexOf(theme, name)).lerp(new Color(hexOf(theme, darker(theme, name))), GRID_STRENGTH).getHexString()}`;

const faceColours = (theme: Theme, name: string): FaceColours => {
  const front = darker(theme, name);
  return { top: hexOf(theme, name), front: hexOf(theme, front), side: hexOf(theme, darker(theme, front)) };
};

/** Paints each face of a flat shape by the way it looks, as a voxel's are. */
const painted = (geometry: BufferGeometry, { top, front, side }: FaceColours): BufferGeometry => {
  const normal = geometry.getAttribute("normal");
  const [up, forwards, across] = [top, front, side].map((hex) => new Color(hex)) as [Color, Color, Color];
  const colours = Array.from({ length: normal.count }, (_, i) => {
    const [x, y, z] = [normal.getX(i), normal.getY(i), normal.getZ(i)].map(Math.abs) as [number, number, number];
    return (y > 0.5 ? up : z >= x ? forwards : across).toArray();
  });
  return geometry.setAttribute("color", new Float32BufferAttribute(colours.flat(), 3));
};

/** The block of a collapsed container: its platform's pattern, as thick as the block is tall. */
const stacked = ({ colours, layers }: VoxelSkin, height: number): VoxelSkin => ({
  colours,
  layers: Array.from({ length: height }, () => layers[0]!),
});

/** The model that stands on a platform as its emblem. */
const emblemMesh = (node: MapNode, skin: VoxelSkin, theme: Theme) =>
  new Mesh(
    voxelGeometry(skin, (key) => faceColours(theme, roleColour(theme, node, skin.colours[key]!))),
    new MeshBasicMaterial({ vertexColors: true }),
  );

/** How iso-pixel draws a Map, separate from the canvas so it can run without WebGL. */
export const createIsoPixelDrawing = (): ThreeDrawing => {
  let outline: ReturnType<typeof createOutlinePass> | undefined;
  const icons = createPixelIcons();
  const bends = createRecall<BufferGeometry>();

  return {
    pixelSize: PIXEL_SIZE,

    settled: icons.settled,

    build(map, theme, redraw = () => {}) {
      icons.reset();
      bends.turn();
      const group = new Group();
      for (const placed of map.nodes) {
        if (isWords(map, placed)) continue;
        // Platforms are drawn as they lie; only what stands on them turns.
        const flat = placed.childCount === undefined && !isPlatform(map, placed);
        const node = flat ? natural(unturned(placed)) : placed;
        const collapsed = node.childCount !== undefined;
        const isContainer = collapsed || isPlatform(map, placed);
        const facing = (name: string): FaceColours => {
          const colours = faceColours(theme, name);
          // A quarter turn swaps which faces look which way, and so their shading.
          return flat && (node.rotate ?? 0) % 180
            ? { top: colours.top, front: colours.side, side: colours.front }
            : colours;
        };
        const draw = (of: MapNode) => {
          const found = getSkin("iso-pixel", of.type) as Skin | undefined;
          // A container is sized by its contents, which a fixed voxel model can't follow.
          let skin = typeof found === "function" ? found(of.size) : isContainer ? undefined : found;
          if (skin && collapsed) skin = stacked(skin, of.size.height);
          const box = skin ? undefined : boxSkin(of, theme);
          const model = skin ?? box!.model;
          const voxels = () =>
            voxelGeometry(model, (key) => {
              const role = model.colours[key]!;
              // A platform's grid and border are shades of its body.
              const shaded = role === "grid" || role === "edge";
              const own = box
                ? pick(theme, node.colors?.[role], box.fallback)
                : roleColour(theme, node, shaded ? "body" : role);
              const name = role === "grid" ? faint(theme, own) : role === "edge" ? contrasting(theme, own) : own;
              return facing(name);
            });
          const inked = (geometry: BufferGeometry) => new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true }));
          const parts = flat ? flatParts(of.type, of.size) : undefined;
          const mesh = parts ? new Group() : inked(voxels());
          for (const { role, geometry } of parts ?? [])
            mesh.add(inked(painted(geometry, facing(roleColour(theme, node, role)))));
          for (const icon of of.icons ?? []) {
            const painted = icons.mesh(of, model, icon, isContainer, theme, redraw);
            if (painted) mesh.add(painted);
          }
          return mesh;
        };
        // A collapsed container stays the square block it is.
        const block = isContainer && !collapsed ? platformSlab(map, node, draw, bends) : undefined;
        const mesh = block?.object ?? draw(node);
        const badge = flat ? undefined : emblemOf(placed);
        const voxels = badge && getSkin("iso-pixel", badge.type);
        if (badge && voxels) mesh.add(emblem(block?.top ?? placed, emblemMesh(badge, voxels as VoxelSkin, theme)));
        const object = flat ? turned(placed, scaled(unturned(placed), mesh)) : mesh;
        object.position.set(node.position.x, node.position.z, node.position.y);
        object.userData.ref = { kind: "node", id: node.id };
        group.add(object);
      }
      const patches = platformOverlaps(
        map,
        (node) => hexOf(theme, roleColour(theme, node, "body")),
        (colour) => new MeshBasicMaterial({ color: colour }),
      );
      for (const patch of patches) group.add(patch);
      for (const link of map.links) group.add(this.link(link, theme));
      return group;
    },

    link(link, theme) {
      const colour = hexOf(theme, pick(theme, link.color, theme.roles.link!));
      const object = cable(
        paintedHeads(link, theme),
        colour,
        hexOf(theme, pick(theme, undefined, colour === hexOf(theme, "blue") ? "white" : "blue")),
      );
      const border = borderOf(link, theme);
      if (border)
        object.traverse((part) => {
          part.userData.border = border;
        });
      return object;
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
