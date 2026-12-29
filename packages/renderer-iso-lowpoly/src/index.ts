/** The `iso-lowpoly` renderer: rounded shapes, full resolution, lit, with soft shadows. */
import { getEntityType, getSkin, type MapLink, type MapNode, type Renderer, type Theme } from "@mariner/core";
import {
  boxName,
  cable,
  emblem,
  emblemOf,
  paintedHeads,
  edgeRibbon,
  outerLook,
  createThreeRenderer,
  isPlatform,
  platformSlab,
  createRecall,
  isWords,
  platformOverlaps,
  flatParts,
  primitive,
  roleName,
  type ThreeDrawing,
  type ThreeRendererOptions,
  natural,
  scaled,
  turned,
  unturned,
} from "@mariner/renderer-three-base";
import {
  BoxGeometry,
  type BufferGeometry,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { animateParts } from "./animate.ts";
import type { LowpolySkin } from "./glb.ts";
import { createLowpolyIcons } from "./icons.ts";
import { lighting } from "./lighting.ts";
import { sharedSkin } from "./models/gadgets.ts";
import { hexFor } from "./themes.ts";

export { glbSkin, type LowpolySkin } from "./glb.ts";
export { lowpolyModels } from "./models/index.ts";
export { hexFor, navy } from "./themes.ts";
export { createLowpolyIcons } from "./icons.ts";
export { lighting } from "./lighting.ts";

const MAX_PIXEL_RATIO = 2;
/** Largest corner radius, in units. */
const RADIUS = 0.35;
const CURVE_SEGMENTS = 3;
/** Selection outlines, in device px: a 1px line all but vanishes at full resolution. */
const HIGHLIGHT_WIDTH = 4;
/** Space left on each side of a box, so that neighbours never fuse. */
const INSET = 0.1;
/** How far a line's edge and the line itself sit above the floor, in units. */
const EDGE_LIFT = 0.01;
const LINE_LIFT = 0.03;
/** Floor tiles: their rough edge length, the grout between them and their thickness. */
// A diagram has thousands of tiles, so their corners are cut coarsely.
const TILE = { size: 3, gap: 0.15, height: 0.3, radius: 0.15, segments: 1 };
/** The line round a platform. */
const BORDER = { width: 0.3, height: 0.08 };

const material = (color: string) => new MeshStandardMaterial({ color, roughness: 0.85, metalness: 0 });

/** Blue pulses on a pale cable, white ones on any other, so that traffic always shows. */
const pulseOn = (theme: Theme, colour: string) => {
  const { r, g, b } = new Color(colour);
  return hexFor(theme, undefined, 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? "blue" : "white");
};

const shadowed = <M extends Mesh>(mesh: M): M => {
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
};

/** How iso-lowpoly draws a Map, separate from the canvas so it can run without WebGL. */
export const createIsoLowpolyDrawing = (): ThreeDrawing => {
  /** Built once per size and reused from one Map to the next. */
  const cache = new Map<string, BufferGeometry>();
  const icons = createLowpolyIcons();
  const bends = createRecall<BufferGeometry>();

  const cached = (key: string, make: () => BufferGeometry) => {
    let geometry = cache.get(key);
    if (!geometry) {
      geometry = make();
      cache.set(key, geometry);
    }
    return geometry;
  };

  /** A rounded box from the origin to (`width`, `height`, `depth`), inset from its sides. */
  const rounded = (
    width: number,
    height: number,
    depth: number,
    inset: number,
    radius: number,
    segments = CURVE_SEGMENTS,
  ) =>
    cached([width, height, depth, inset, radius, segments].join(), () => {
      const [w, d] = [width - 2 * inset, depth - 2 * inset];
      const corner = Math.min(radius, w / 4, height / 4, d / 4);
      return new RoundedBoxGeometry(w, height, d, segments, corner).translate(width / 2, height / 2, depth / 2);
    });

  /** The sharp box that highlighting traces: tracing the curves would draw every facet. */
  const outline = (width: number, height: number, depth: number, inset: number) =>
    cached(["outline", width, height, depth, inset].join(), () =>
      new BoxGeometry(width - 2 * inset, height, depth - 2 * inset).translate(width / 2, height / 2, depth / 2),
    );

  /** The body of an entity until it has a model of its own. */
  const box = ({ type, size: { width, depth, height }, colors }: MapNode, theme: Theme) => {
    const colour = hexFor(theme, colors?.body, boxName(theme, type));
    const mesh = new Mesh(rounded(width, height, depth, INSET, RADIUS), material(colour));
    mesh.userData.outline = outline(width, height, depth, INSET);
    return mesh;
  };

  /** A plain shape: a solid in the body colour, or a flat one with each part in its role's. */
  const shaped = ({ type, size, colors }: MapNode, theme: Theme) => {
    const parts = flatParts(type, size);
    if (parts) {
      const whole = new Group();
      for (const { role, geometry } of parts)
        whole.add(shadowed(new Mesh(geometry, material(hexFor(theme, colors?.[role], roleName(theme, type, role))))));
      whole.userData.outline = outline(size.width, size.height, size.depth, INSET);
      return whole;
    }
    const geometry = primitive(type, size);
    if (!geometry) return undefined;
    const mesh = shadowed(new Mesh(geometry, material(hexFor(theme, colors?.body, roleName(theme, type, "body")))));
    mesh.userData.outline = outline(size.width, size.height, size.depth, INSET);
    return mesh;
  };

  const bodyOf = ({ type, colors }: MapNode, theme: Theme) =>
    hexFor(theme, colors?.body, roleName(theme, type, "body"));
  const shade = (colour: string, towards: string, by: number) =>
    `#${new Color(colour).lerp(new Color(towards), by).getHexString()}`;

  /** A slab with a floor of rounded tiles on top, and one thin border; all shades of its colour. */
  const platform = (node: MapNode, theme: Theme) => {
    const { width, depth, height } = node.size;
    const body = bodyOf(node, theme);
    const thickness = Math.min(TILE.height, height / 2);
    // Sunk a little into the tiles, so that their rounded undersides leave no gap.
    const under = height - thickness / 2;
    // The slab shows between the tiles: the grid.
    const slab = new Mesh(rounded(width, under, depth, 0, TILE.radius), material(shade(body, "#000000", 0.4)));
    slab.userData.outline = outline(width, height, depth, 0);

    const columns = Math.max(1, Math.round(width / TILE.size));
    const rows = Math.max(1, Math.round(depth / TILE.size));
    const [across, deep] = [width / columns, depth / rows];
    const tiles = new InstancedMesh(
      rounded(across, thickness, deep, TILE.gap / 2, TILE.radius, TILE.segments),
      material(body),
      columns * rows,
    );
    const at = new Matrix4();
    for (let i = 0; i < columns * rows; i++) {
      tiles.setMatrixAt(
        i,
        at.makeTranslation((i % columns) * across, height - thickness, Math.floor(i / columns) * deep),
      );
    }
    // The slab casts the platform's shadow; the tiles only need to catch them.
    tiles.receiveShadow = true;
    slab.add(tiles);

    const edge = material(shade(body, "#ffffff", 0.45));
    for (const [x, z, w, d] of [
      [0, 0, width, BORDER.width],
      [0, depth - BORDER.width, width, BORDER.width],
      [0, 0, BORDER.width, depth],
      [width - BORDER.width, 0, BORDER.width, depth],
    ] as const) {
      const strip = new Mesh(rounded(w, BORDER.height + thickness, d, 0, 0.05, 1), edge);
      strip.position.set(x, height - thickness, z);
      strip.receiveShadow = true;
      slab.add(strip);
    }
    return slab;
  };

  /** The entity's registered model, in the colours of its type's roles; nothing without one. */
  const skinned = ({ type, size, colors }: MapNode, theme: Theme) => {
    const skin = (getSkin("iso-lowpoly", type) as LowpolySkin | undefined) ?? sharedSkin(type);
    if (!skin) return undefined;
    const roles = getEntityType(type)?.colourRoles ?? [];
    const model = skin(
      size,
      Object.fromEntries(roles.map((role) => [role, hexFor(theme, colors?.[role], roleName(theme, type, role))])),
    );
    model.traverse((part) => {
      if ((part as Mesh).isMesh) shadowed(part as Mesh);
    });
    // One box round the whole model: tracing every part would be a thicket.
    model.userData.outline = outline(size.width, size.height, size.depth, INSET);
    return model;
  };

  const drawLink = (link: MapLink, theme: Theme) => {
    const colour = hexFor(theme, link.color, theme.roles.link!);
    const line = cable(paintedHeads(link, theme), colour, pulseOn(theme, colour));
    // The edge is the line's own outer part, in the theme's outline unless the Source sets one.
    const outer = outerLook(link, theme, { colour: theme.outline, opacity: 1 });
    if (outer) {
      // The line sits a little above its edge, and the edge a little above the floor, so that they stack.
      for (const part of line.children) part.position.y += LINE_LIFT;
      const edge = edgeRibbon(link, outer);
      edge.position.y = EDGE_LIFT;
      line.add(edge);
    }
    return line;
  };

  return {
    maxPixelRatio: MAX_PIXEL_RATIO,
    highlightWidth: HIGHLIGHT_WIDTH,

    settled: icons.settled,

    build(map, theme, redraw = () => {}) {
      icons.reset();
      bends.turn();
      const group = new Group();
      for (const [index, placed] of map.nodes.entries()) {
        if (isWords(map, placed)) continue;
        let node = placed;
        const isContainer = node.childCount !== undefined || isPlatform(map, placed);
        if (!isContainer) node = natural(unturned(placed));
        // A collapsed container stays the square block it is.
        const block =
          isContainer && node.childCount === undefined
            ? platformSlab(map, node, (unit) => shadowed(platform(unit, theme)), bends)
            : undefined;
        const mesh = isContainer
          ? (block?.object ?? shadowed(platform(node, theme)))
          : (skinned(node, theme) ?? shaped(node, theme) ?? shadowed(box(node, theme)));
        const badge = isContainer ? emblemOf(node) : undefined;
        const badged = badge && skinned(badge, theme);
        if (badged) mesh.add(emblem(block?.top ?? node, badged));
        animateParts(mesh, index);
        icons.add(block?.slab ?? mesh, block?.unit ?? node, isContainer, theme, redraw);
        const object = isContainer ? mesh : turned(placed, scaled(unturned(placed), mesh));
        object.position.set(node.position.x, node.position.z, node.position.y);
        object.userData.ref = { kind: "node", id: node.id };
        group.add(object);
      }
      for (const patch of platformOverlaps(
        map,
        (node) => bodyOf(node, theme),
        (colour) => material(`#${colour.getHexString()}`),
      )) {
        group.add(patch);
      }
      for (const link of map.links) group.add(drawLink(link, theme));
      group.add(...lighting(map));
      return group;
    },

    link: drawLink,

    render(gl, scene, camera, { animating }) {
      gl.shadowMap.enabled = true;
      // What animates casts next to no shadow, so the map is only redrawn when the rest changes.
      gl.shadowMap.autoUpdate = false;
      gl.shadowMap.needsUpdate = !animating;
      gl.render(scene, camera);
    },

    dispose() {
      for (const geometry of cache.values()) geometry.dispose();
      cache.clear();
    },
  };
};

export const createIsoLowpolyRenderer = (options?: ThreeRendererOptions): Renderer =>
  createThreeRenderer(createIsoLowpolyDrawing(), options);
