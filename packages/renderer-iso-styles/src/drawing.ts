/** A `Style` turned into what the Three.js base draws a Map with. */
import {
  getEntityType,
  type MapNode,
  type MarinerMap,
  registryRevision,
  type Renderer,
  type StyleSize,
  type Theme,
} from "@mariner/core";
import { createLowpolyIcons } from "@mariner/renderer-iso-lowpoly";
import {
  boxName,
  bodyPath,
  paintedHeads,
  cable,
  drawnAs,
  emblem,
  emblemOf,
  createThreeRenderer,
  isPlatform,
  platformSlab,
  createRecall,
  isWords,
  platformOverlaps,
  flatParts,
  primitive,
  traffic,
  roleName,
  sharedDrawing,
  type ThreeDrawing,
  type ThreeRendererOptions,
  turned,
  unturned,
} from "@mariner/renderer-three-base";
import { BoxGeometry, type BufferGeometry, type Color, Group, MeshBasicMaterial } from "three";
import { standing } from "./devices.ts";
import { type Finish, type Kit, mould } from "./kit.ts";
import type { Model, Style, Surroundings } from "./style.ts";
import { hexFor } from "./themes.ts";

/** Selection outlines, in device px. */
const HIGHLIGHT_WIDTH = 4;

/** Whether the style draws a type from its Pack's shared drawing in a mount of its own. */
const isMounted = (style: Style, type: string) =>
  Boolean(style.mounted && !style.models[type] && !style.footprints?.[type] && sharedDrawing(type));

/** The style's footprint for a type, if it isn't the type's own. */
const footprintFor = (style: Style, type: string): StyleSize | undefined => {
  if (!isMounted(style, type)) return style.footprints?.[type];
  return style.mounted!.footprint(getEntityType(type)!.size);
};

export const sizeFor = (style: Style, type: string): Required<StyleSize> | undefined => {
  const own = getEntityType(type)?.size;
  return own && { ...own, ...footprintFor(style, type) };
};

/** The style's own model of a type, else its Pack's shared drawing made in this style. */
const modelOf = (style: Style, type: string): Model | undefined => {
  const gadget = style.models[type] ? undefined : sharedDrawing(type);
  if (!gadget) return style.models[type];
  return style.mounted?.model(gadget) ?? standing(style, gadget);
};

/** Units round a Platform that its scenery may look at. */
const NEAR = 3;

/** What of the Map a Platform's scenery goes by: where things are close to it, and no more. */
const nearby = (map: MarinerMap, { position: at, size }: MapNode): Surroundings => {
  const close = (x0: number, y0: number, x1: number, y1: number) =>
    x0 < at.x + size.width + NEAR && x1 > at.x - NEAR && y0 < at.y + size.depth + NEAR && y1 > at.y - NEAR;
  return {
    nodes: map.nodes
      .filter(({ position: p, size: s }) => close(p.x, p.y, p.x + s.width, p.y + s.depth))
      .map(({ id, parent, type, position, size }) => ({
        id,
        ...(parent !== undefined && { parent }),
        type,
        position,
        size,
      })),
    // Each leg as a line of its own, as the others may be far away.
    links: map.links.flatMap(({ path }) =>
      path.slice(1).flatMap((b, i) => {
        const a = path[i]!;
        const by = close(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.max(a.x, b.x), Math.max(a.y, b.y));
        return by ? [{ path: [a, b] }] : [];
      }),
    ),
  };
};

const plain: Model = (kit, { body }, _theme, { width, depth, height }) => {
  kit.box(body!, [0.2, 0, 0.2], [width - 0.2, height, depth - 0.2]);
};

export const createStyleDrawing = (style: Style): ThreeDrawing => {
  const icons = createLowpolyIcons();
  const bends = createRecall<BufferGeometry>();
  const outlines = new Map<string, BoxGeometry>();
  let lit = false;
  /** What each look of an object, Platform or its scenery has been drawn as, in `finish`: a large diagram has a few, many times over. */
  let moulds = createRecall<() => Group>();
  let finish: Finish;
  /** What `finish` and `moulds` are for. */
  let madeFor: readonly unknown[] = [];

  /** The sharp box that highlighting traces. */
  const outline = (width: number, height: number, depth: number) => {
    const key = [width, height, depth].join();
    let geometry = outlines.get(key);
    if (!geometry) {
      geometry = new BoxGeometry(width, height, depth).translate(width / 2, height / 2, depth / 2);
      outlines.set(key, geometry);
    }
    return geometry;
  };

  const coloursOf = ({ type, colors }: MapNode, theme: Theme) => {
    const roles = getEntityType(type)?.colourRoles ?? ["body"];
    const limit = style.limit?.(theme);
    const fallback = (role: string) =>
      (theme.roles[`${type}.${role}`] ?? theme.roles[role])
        ? roleName(theme, type, role, limit)
        : boxName(theme, type, limit);
    return Object.fromEntries(roles.map((role) => [role, hexFor(theme, colors?.[role], fallback(role))]));
  };

  return {
    maxPixelRatio: 2,
    highlightWidth: HIGHLIGHT_WIDTH,
    footprint: (type) => footprintFor(style, type),
    ...(style.labels && { labels: style.labels }),
    settled: icons.settled,

    build(map, theme, redraw = () => {}) {
      icons.reset();
      const revision = registryRevision();
      if (madeFor[0] !== theme || madeFor[1] !== revision) {
        madeFor = [theme, revision];
        finish = style.finish(theme);
        moulds = createRecall();
      }
      moulds.turn();
      bends.turn();
      const cast = (key: readonly unknown[], draw: (kit: Kit) => void) =>
        moulds.get(JSON.stringify(key), () => mould(finish, draw))();
      const group = new Group();
      for (const placed of map.nodes) {
        if (isWords(map, placed)) continue;
        const isContainer = placed.childCount !== undefined || isPlatform(map, placed);
        const node = isContainer ? placed : unturned(placed);
        const colours = coloursOf(node, theme);
        /** As the style draws it, before any resizing by the text. A flat shape is made at the size it has. */
        const size =
          isContainer || getEntityType(node.type)?.flat ? node.size : (sizeFor(style, node.type) ?? node.size);
        const drawPlatform = (of: MapNode) =>
          cast(["platform", of.type, of.platformRadius, of.size, colours.body], (kit) =>
            style.platform(kit, of.size, colours.body!, theme, of),
          );
        const draw = () => {
          // A platform may be drawn by any of its node.
          if (isContainer) return drawPlatform(node);
          return cast(["object", node.type, size.width, size.height, size.depth, colours], (kit) => {
            const parts = flatParts(node.type, size);
            for (const { role, geometry } of parts ?? []) kit.mesh(colours[role]!, geometry);
            if (parts) return;
            const own = modelOf(style, node.type);
            const shape = own ? undefined : primitive(node.type, size);
            if (shape) kit.mesh(colours.body!, shape);
            else (own ?? plain)(kit, colours, theme, size);
          });
        };
        // A collapsed container stays the square block it is.
        const block =
          isContainer && node.childCount === undefined ? platformSlab(map, node, drawPlatform, bends) : undefined;
        const mesh = (block?.object as Group | undefined) ?? draw();
        if (!block) mesh.userData.outline = outline(size.width, size.height, size.depth);
        /** What stands on a platform, or round it, goes by where its top is drawn. */
        const stoodOn = block?.top ?? node;
        if (isContainer && style.scenery) {
          const near = nearby(map, stoodOn);
          const around = cast(["scenery", node.id, node.type, node.position, stoodOn.size, colours.body, near], (kit) =>
            style.scenery!(kit, stoodOn.size, stoodOn, near, colours.body!),
          );
          around.traverse((part) => (part.raycast = () => {}));
          // Inside the platform, so that selecting it traces the slab alone.
          mesh.add(around);
        }
        const badge = isContainer ? emblemOf(node) : undefined;
        const gadget = badge && sharedDrawing(badge.type);
        if (gadget)
          mesh.add(
            emblem(
              stoodOn,
              cast(["emblem", badge.type, badge.size, colours], (kit) =>
                standing(style, gadget)(kit, colours, theme, badge.size),
              ),
            ),
          );
        let object = mesh;
        if (!isContainer) {
          const { width, depth, height } = node.size;
          if (width !== size.width || depth !== size.depth || height !== size.height) {
            mesh.scale.set(width / size.width, height / size.height, depth / size.depth);
            object = new Group();
            object.add(mesh);
          }
        }
        const iconed = new Group();
        iconed.add(object);
        let holder = iconed;
        if (!isContainer && isMounted(style, node.type)) {
          // Slots are where the type has them, so its icons go on from the drawing's corner, not the mount's.
          const own = getEntityType(node.type)!.size;
          const [x, y, z] = [
            node.size.width / size.width,
            node.size.height / size.height,
            node.size.depth / size.depth,
          ];
          const [left, back] = [((size.width - own.width) / 2) * x, ((size.depth - own.depth) / 2) * z];
          iconed.position.set(left, style.mounted!.lift * y, back);
          object.position.copy(iconed.position).negate();
          iconed.userData.iconsUnderGlass = true;
          const drawn = { width: own.width * x, depth: own.depth * z, height: own.height * y };
          icons.add(iconed, { ...node, size: drawn }, false, theme, redraw);
          holder = new Group();
          holder.add(iconed);
          // Icons are placed on the node's own size.
        } else icons.add(block?.slab ?? iconed, block?.unit ?? node, isContainer, theme, redraw);
        const stood = isContainer ? holder : (turned(placed, holder) as Group);
        // Out of step with its neighbours.
        const phase = group.children.length * 0.618;
        stood.traverse((part) => {
          const move = part.userData.animate as ((seconds: number) => void) | undefined;
          if (move) part.userData.animate = (seconds: number) => move(seconds + phase);
        });
        stood.position.set(placed.position.x, placed.position.z, placed.position.y);
        stood.userData.ref = { kind: "node", id: placed.id };
        group.add(stood);
      }
      const bodyOf = (node: MapNode) => coloursOf(node, theme).body!;
      for (const patch of platformOverlaps(map, bodyOf, (colour: Color) => new MeshBasicMaterial({ color: colour }))) {
        group.add(patch);
      }
      for (const link of map.links) group.add(this.link(link, theme));
      const lights = style.lights?.(map) ?? [];
      lit = lights.length > 0;
      if (lit) group.add(...lights);
      return group;
    },

    link(link, theme) {
      const headed = paintedHeads(link, theme);
      // A line with bandwidth takes its band's colour, and so does whatever a style draws along it.
      const { colour } = drawnAs(link, hexFor(theme, link.color, theme.roles.link!));
      const line = style.cable?.(headed, colour, theme) ?? cable(headed, colour);
      // Traffic stops short of the arrowheads, further for riding higher, so that they stay clear.
      const flow = style.traffic(theme, colour);
      const clear = bodyPath(link, style.head && ((forward) => style.head!(link, forward)), 0.2 + (flow.lift ?? 0) * 2);
      const moving = traffic({ ...link, path: clear }, flow);
      if (moving) line.add(moving);
      return line;
    },

    render(gl, scene, camera, { animating }) {
      gl.shadowMap.enabled = lit;
      gl.shadowMap.autoUpdate = false;
      gl.shadowMap.needsUpdate = lit && !animating;
      gl.render(scene, camera);
    },

    dispose() {
      for (const geometry of outlines.values()) geometry.dispose();
      outlines.clear();
    },
  };
};

export const createStyleRenderer = (style: Style, options?: ThreeRendererOptions): Renderer =>
  createThreeRenderer(createStyleDrawing(style), options);
