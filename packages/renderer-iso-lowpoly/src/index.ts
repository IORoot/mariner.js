/** The `iso-lowpoly` renderer: rounded shapes, full resolution, lit, with soft shadows. */
import { getEntityType, getSkin, type MapNode, type Renderer, type Theme } from "@infrastructuremap/core";
import {
  boxName,
  cable,
  createThreeRenderer,
  roleName,
  type ThreeDrawing,
  type ThreeRendererOptions,
  turned,
  unturned,
} from "@infrastructuremap/renderer-three-base";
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
import { platformTrim } from "./models/platforms.ts";
import { hexFor } from "./themes.ts";
import { placeWalls, WALL, walls } from "./walls.ts";

export { glbSkin, type LowpolySkin } from "./glb.ts";
export { lowpolyModels } from "./models/index.ts";
export { navy } from "./themes.ts";

const MAX_PIXEL_RATIO = 2;
/** Largest corner radius, in units. */
const RADIUS = 0.35;
const CURVE_SEGMENTS = 3;
/** Selection outlines, in device px: a 1px line all but vanishes at full resolution. */
const HIGHLIGHT_WIDTH = 4;
/** Space left on each side of a box, so that neighbours never fuse. */
const INSET = 0.1;
/** Floor tiles: their rough edge length, the grout between them and their thickness. */
// A diagram has thousands of tiles, so their corners are cut coarsely.
const TILE = { size: 3, gap: 0.15, height: 0.3, radius: 0.15, segments: 1 };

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

  const cached = (key: string, make: () => BufferGeometry) => {
    let geometry = cache.get(key);
    if (!geometry) cache.set(key, (geometry = make()));
    return geometry;
  };

  /** A rounded box from the origin to (`width`, `height`, `depth`), inset from its sides. */
  const rounded = (width: number, height: number, depth: number, inset: number, radius: number, segments = CURVE_SEGMENTS) =>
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

  /** A slab with a floor of rounded tiles on top; a collapsed container is a thick one. */
  const platform = ({ type, size: { width, depth, height }, colors }: MapNode, theme: Theme) => {
    const colour = (role: string) => hexFor(theme, colors?.[role], roleName(theme, type, role));
    const thickness = Math.min(TILE.height, height / 2);
    // Sunk a little into the tiles, so that their rounded undersides leave no gap.
    const under = height - thickness / 2;
    const slab = new Mesh(rounded(width, under, depth, 0, TILE.radius), material(colour("accent")));
    slab.userData.outline = outline(width, height, depth, 0);

    const columns = Math.max(1, Math.round(width / TILE.size));
    const rows = Math.max(1, Math.round(depth / TILE.size));
    const [across, deep] = [width / columns, depth / rows];
    const tiles = new InstancedMesh(
      rounded(across, thickness, deep, TILE.gap / 2, TILE.radius, TILE.segments),
      material(colour("body")),
      columns * rows,
    );
    const at = new Matrix4();
    for (let i = 0; i < columns * rows; i++) {
      tiles.setMatrixAt(i, at.makeTranslation((i % columns) * across, height - thickness, Math.floor(i / columns) * deep));
    }
    // The slab casts the platform's shadow; the tiles only need to catch them.
    tiles.receiveShadow = true;
    slab.add(tiles);
    const trim = platformTrim(type)?.(
      { width, depth, height },
      { body: colour("body"), accent: colour("accent"), light: colour("light") },
    );
    if (trim) {
      // Low enough to cast nothing worth drawing.
      trim.traverse((part) => void (part.receiveShadow = true));
      slab.add(trim);
    }
    return slab;
  };

  /** A platform's walls: the pair along x (back and front) and the pair along z (left and right). */
  const walled = (node: MapNode, theme: Theme) => {
    const { width, depth } = node.size;
    const paint = material(hexFor(theme, node.colors?.accent, roleName(theme, node.type, "accent")));
    return walls(node.size, (along, length) =>
      shadowed(
        new Mesh(
          along === "x"
            ? rounded(length, WALL.height, WALL.thickness, 0, TILE.radius)
            : rounded(WALL.thickness, WALL.height, length, 0, TILE.radius),
          paint,
        ),
      ),
    );
  };

  /** The entity's registered model, in the colours of its type's roles; nothing without one. */
  const skinned = ({ type, size, colors }: MapNode, theme: Theme) => {
    const skin = getSkin("iso-lowpoly", type) as LowpolySkin | undefined;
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

  return {
    maxPixelRatio: MAX_PIXEL_RATIO,
    highlightWidth: HIGHLIGHT_WIDTH,

    settled: icons.settled,

    build(map, theme, redraw = () => {}) {
      icons.reset();
      const group = new Group();
      const platforms = new Set(map.nodes.map((node) => node.parent));
      for (const [index, placed] of map.nodes.entries()) {
        let node = placed;
        // An empty zone or rack is still a floor, not a box.
        const isContainer =
          node.childCount !== undefined || platforms.has(node.id) || (!!platformTrim(node.type) && !getSkin("iso-lowpoly", node.type));
        if (!isContainer) node = unturned(placed);
        const mesh = isContainer
          ? shadowed(platform(node, theme))
          : (skinned(node, theme) ?? shadowed(box(node, theme)));
        animateParts(mesh, index);
        // A collapsed container is a block with nothing in it to wall in.
        if (node.walls && isContainer && node.childCount === undefined) mesh.add(...walled(node, theme));
        icons.add(mesh, node, isContainer, theme, redraw);
        const object = isContainer ? mesh : turned(placed, mesh);
        object.position.set(node.position.x, node.position.z, node.position.y);
        object.userData.ref = { kind: "node", id: node.id };
        group.add(object);
      }
      for (const link of map.links) {
        const colour = hexFor(theme, link.color, theme.roles.link!);
        group.add(cable(link, colour, pulseOn(theme, colour)));
      }
      group.add(...lighting(map));
      return group;
    },

    render(gl, scene, camera, { animating }) {
      placeWalls(scene, camera);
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
