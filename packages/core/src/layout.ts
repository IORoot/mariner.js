import { TOP_LABEL, topLabelStyle, nodeFields, STALE_AFTER } from "./attributes.ts";
import { lookOf, readLabel } from "./look.ts";
import ELK, { type ElkNode } from "elkjs/lib/elk.bundled.js";
import { isWordsType, type Registry } from "./entities.ts";
import type { MarinerMap, MapHeader, MapLink, MapNode } from "./map.ts";
import { place, type Resting } from "./place.ts";
import { decidingLinks, route, type Routed } from "./route.ts";
import { turnRect, turnSize, turnsOf } from "./turn.ts";
import {
  type Document,
  type LinkOperator,
  type NodeStatement,
  type Offset,
  RELATION_ENDS,
  RELATION_STARTS,
  type RelationOperator,
  type Token,
} from "./syntax.ts";
import type { HeadShape } from "./renderer.ts";

const LINK_KINDS: Record<Exclude<LinkOperator, RelationOperator>, Pick<MapLink, "style" | "arrows">> = {
  "-->": { style: "solid", arrows: "forward" },
  "<-->": { style: "solid", arrows: "both" },
  "---": { style: "solid", arrows: "none" },
  "-.->": { style: "dashed", arrows: "forward" },
  "==>": { style: "thick", arrows: "forward" },
};

/** How an operator draws its line, and the heads a relationship operator puts on its ends. */
const kindOf = (
  operator: LinkOperator,
): Pick<MapLink, "style" | "arrows"> & { readonly startHead?: HeadShape; readonly endHead?: HeadShape } => {
  if (Object.hasOwn(LINK_KINDS, operator)) return LINK_KINDS[operator as keyof typeof LINK_KINDS];
  return {
    style: operator.slice(2, 4) === ".." ? "dashed" : "solid",
    arrows: "both",
    startHead: RELATION_STARTS[operator.slice(0, 2) as keyof typeof RELATION_STARTS],
    endHead: RELATION_ENDS[operator.slice(4) as keyof typeof RELATION_ENDS],
  };
};

const OPTIONS = {
  "elk.algorithm": "layered",
  "elk.direction": "RIGHT",
  // Room for cables between entities; snapping to units moves a node by under 1.
  "elk.spacing.nodeNode": "4",
  "elk.spacing.componentComponent": "4",
  "elk.layered.spacing.nodeNodeBetweenLayers": "8",
  // elk's defaults for these are 10, which in units is far too airy.
  "elk.spacing.edgeNode": "2",
  "elk.spacing.edgeEdge": "2",
  "elk.layered.spacing.edgeNodeBetweenLayers": "2",
  "elk.layered.spacing.edgeEdgeBetweenLayers": "2",
  "elk.padding": "[top=2,left=2,bottom=2,right=2]",
};

/** Keep Source order where it doesn't cost crossings, so typing moves less. */
export const FLAT_OPTIONS = { ...OPTIONS, "elk.layered.considerModelOrder.strategy": "NODES_AND_EDGES" };

/** elk doesn't hand spacing down to a container's contents, so each one gets it all again. */
const CONTAINER_OPTIONS = { ...OPTIONS, "elk.padding": "[top=4,left=4,bottom=4,right=4]" };

/**
 * What decided a layout: two that are equal in this have the same places and
 * Routes. All else in a Source only changes how they look.
 */
export interface Decided {
  /** Every node's, in order. */
  readonly ids: readonly string[];
  /** The rest, as JSON that names nodes by their place in `ids`, so that a rename changes only those. */
  readonly rest: string;
}

const decidedBy = ({ nodes, header }: Document, links: readonly Routed[], registry: Registry): Decided => {
  const ids = nodes.map(({ id }) => id.text);
  const indexOf = new Map(ids.map((id, index) => [id, index]));
  const types = [...new Set(nodes.map(({ type }) => type.text))];
  return {
    ids,
    rest: JSON.stringify([
      // Packs can arrive at any time, and replace a type.
      types.map((name) => {
        const { size, platform, anchors } = registry.type(name)!;
        return [name, size, Boolean(platform), anchors];
      }),
      // All of a placement, so that one more way of placing can't be missed here.
      nodes.map(({ type, parent, placement: { beside, ...placement } }) => [
        type.text,
        parent === undefined ? null : indexOf.get(parent),
        placement,
        beside && { ...beside, target: indexOf.get(beside.target.text) },
      ]),
      decidingLinks(links, indexOf),
      // Depth moves what stands on a platform, and the lines on it.
      header?.["platform-depth"]?.text,
      nodes.map((node) => nodeFields(node).platformDepth),
    ]),
  };
};

const sameDecided = (a: Decided, b: Decided) =>
  a.rest === b.rest && a.ids.length === b.ids.length && a.ids.every((id, index) => id === b.ids[index]);

/**
 * What went into a Map's positions that the Map itself doesn't say. Plain data,
 * so that it can be copied between threads.
 */
export interface Memory {
  /** The nudges it includes, by node. */
  readonly nudges: ReadonlyMap<string, Offset>;
  /**
   * By container: from the corner `at` counts from to the platform's corner,
   * which differ once something inside reaches past it.
   */
  readonly shifts: ReadonlyMap<string, Offset>;
  /** By container: the same as its parent sees it, which differs if it is turned. */
  readonly anchors: ReadonlyMap<string, Offset>;
  /** Absent for a Map that `parse` didn't make. */
  readonly decided?: Decided;
}

/** The layout to stay close to. */
export interface Previous extends Memory {
  readonly map: MarinerMap;
}

const restingPlaces = ({ map, nudges, shifts, anchors }: Previous): Map<string, Resting> => {
  const byId = new Map(map.nodes.map((node) => [node.id, node]));
  const none = { x: 0, y: 0 };
  return new Map(
    map.nodes.map(({ id, parent, position, size }) => {
      const shift = anchors.get(id) ?? none;
      const nudge = nudges.get(id) ?? none;
      // From the parent's corner, as it was before the parent was turned.
      const container = parent === undefined ? undefined : byId.get(parent)!;
      const local = container
        ? turnRect(
            {
              x: position.x - container.position.x,
              y: position.y - container.position.y,
              width: size.width,
              depth: size.depth,
            },
            container.size,
            4 - turnsOf(container),
          )
        : position;
      const within = (parent !== undefined && shifts.get(parent)) || none;
      const spot = { x: local.x + within.x - shift.x - nudge.x, y: local.y + within.y - shift.y - nudge.y };
      return [id, { ...spot, ...(parent !== undefined && { parent }) }];
    }),
  );
};

const settingsOf = ({
  renderer,
  camera,
  look,
  [STALE_AFTER]: staleAfter,
  [TOP_LABEL]: topLabel,
  ...header
}: NonNullable<Document["header"]>): MapHeader => ({
  ...(look && looked(Object.entries(look).map(([key, token]) => [key, token.text] as const))),
  ...(renderer && { renderer: renderer.text }),
  ...(camera && { camera: camera.value }),
  ...(staleAfter && { staleAfter: Number(staleAfter.text) }),
  ...(topLabel && { topLabel: topLabel.text === "on" }),
  ...topLabelStyle((key) => header[key]?.text),
});

/**
 * Where elkjs puts each entity (a node with nothing in it), snapped to whole
 * units, then moved as the Source says. Containers are sized from their contents
 * rather than taken from elk.
 */
const placeNodes = async ({ nodes, links, header }: Document, registry: Registry, previous?: Previous) => {
  const depths = new Map(
    nodes.map((node) => [
      node.id.text,
      Number(nodeFields(node).platformDepth ?? header?.["platform-depth"]?.text ?? 1),
    ]),
  );
  // The parser has already rejected types that aren't registered.
  const sizeOf = new Map(
    nodes.map(({ id, type, placement }) => {
      const entityType = registry.type(type.text)!;
      const { size: own, platform } = entityType;
      const written = { ...own, ...placement.size };
      // A resized object keeps its proportions upwards; a platform is just a slab, words lie flat, and
      // a flat shape is as high at any size.
      if (
        placement.size &&
        !platform &&
        !isWordsType(entityType) &&
        !entityType.flat &&
        !nodes.some((node) => node.parent === id.text)
      ) {
        written.height = Math.max(
          1,
          Math.round(own.height * Math.min(written.width / own.width, written.depth / own.depth)),
        );
      }
      if (platform) written.height = depths.get(id.text)!;
      return [id.text, turnSize(written, placement.turns ?? 0)];
    }),
  );
  const childrenOf = new Map<string | undefined, NodeStatement[]>();
  for (const node of nodes) childrenOf.set(node.parent, [...(childrenOf.get(node.parent) ?? []), node]);

  const elkNode = ({ id }: NodeStatement): ElkNode => {
    const children = childrenOf.get(id.text);
    return children
      ? { id: id.text, layoutOptions: CONTAINER_OPTIONS, children: children.map(elkNode) }
      : { id: id.text, width: sizeOf.get(id.text)!.width, height: sizeOf.get(id.text)!.depth };
  };
  const graph = await new ELK().layout({
    id: "root",
    // With containers, links between their contents must shape the layout too;
    // elk can't also honour model order then.
    layoutOptions: childrenOf.size > 1 ? { ...OPTIONS, "elk.hierarchyHandling": "INCLUDE_CHILDREN" } : FLAT_OPTIONS,
    children: (childrenOf.get(undefined) ?? []).map(elkNode),
    // A line that starts on the ground has no node for elk to join it to.
    edges: links.flatMap(({ from, fromPoint, to }, index) =>
      to && !fromPoint ? [{ id: `${index}`, sources: [from.text], targets: [to.text] }] : [],
    ),
  });

  // elk's positions are relative to the parent; its y is our ground-plane y.
  const corners = new Map<string, { x: number; y: number }>();
  const visit = (node: ElkNode, left: number, top: number) => {
    for (const child of node.children ?? []) {
      const [x, y] = [left + child.x!, top + child.y!];
      corners.set(child.id, { x: Math.round(x), y: Math.round(y) });
      visit(child, x, y);
    }
  };
  visit(graph, 0, 0);

  return place(nodes, corners, sizeOf, depths, previous && restingPlaces(previous));
};

type Boxes = ReturnType<typeof place>["boxes"];

/** Where a Map has its nodes, as `place` gives it. */
const boxesIn = ({ nodes }: MarinerMap): Boxes =>
  new Map(nodes.map(({ id, position, size, rotate }) => [id, { position, size, ...(rotate && { rotate }) }]));

const mapNodes = (nodes: Document["nodes"], boxes: Boxes): MapNode[] => {
  // Keys go in this order, so the Map's raw JSON reads the same as it always has.
  const only = (fields: Partial<MapNode>, keys: (keyof MapNode)[]) =>
    Object.fromEntries(keys.filter((key) => key in fields).map((key) => [key, fields[key]]));
  return nodes.map((node) => {
    const fields = nodeFields(node);
    return {
      id: node.id.text,
      type: node.type.text,
      ...(node.label && { label: readLabel(node.label.text) }),
      ...only(fields, ["look"]),
      ...(node.parent !== undefined && { parent: node.parent }),
      ...only(fields, ["colors", "opacity"]),
      ...boxes.get(node.id.text)!,
      ...only(fields, [
        "icons",
        "collapsed",
        "topLabel",
        "topLabelSize",
        "topLabelAlign",
        "topLabelColor",
        "platformDepth",
        "platformRadius",
        "alsoIn",
      ]),
    };
  });
};

/** The `look` of a node or link, given its label attributes as written. */
const looked = (written: readonly (readonly [string, string])[]) => {
  const look = lookOf(Object.fromEntries(written));
  return look && { look };
};

/**
 * The heads a link's Map records: those written, else its relationship operator's, which
 * `arrowheads` takes off an end it leaves out.
 */
const headsOf = (
  kind: { readonly startHead?: HeadShape; readonly endHead?: HeadShape },
  arrowheads: MapLink["arrowheads"],
  startHead: HeadShape | undefined,
  endHead: HeadShape | undefined,
) => {
  const kept = (end: "start" | "end") => !arrowheads || arrowheads === end || arrowheads === "both";
  const start = startHead ?? (kept("start") ? kind.startHead : undefined);
  const far = endHead ?? (kept("end") ? kind.endHead : undefined);
  return { ...(start && { startHead: start }), ...(far && { endHead: far }) };
};

/**
 * Places the nodes, then routes the links between them. If all that decides
 * those is as it was in `previous`, they are taken from it.
 */
export const layout = async (document: Document, registry: Registry, previous?: Previous) => {
  const routed = document.links.map(({ from, fromPoint, to, point, fromSide, toSide, fromAt, toAt, via }) => ({
    ...(fromPoint ? { fromPoint } : { from: from.text }),
    ...(to && { to: to.text }),
    ...(point && { toPoint: point }),
    ...(fromSide && { fromSide }),
    ...(toSide && { toSide }),
    ...(fromAt !== undefined && { fromAt }),
    ...(toAt !== undefined && { toAt }),
    ...(via && { via }),
  }));
  const decided = decidedBy(document, routed, registry);
  const kept = previous?.decided && sameDecided(previous.decided, decided) ? previous : undefined;
  const { boxes, shifts, anchors } = kept
    ? { ...kept, boxes: boxesIn(kept.map) }
    : await placeNodes(document, registry, previous);
  const nodes = mapNodes(document.nodes, boxes);
  // elk's own edge routes don't survive snapping or manual placement, so ours replace them.
  const { paths, statesSearched } = kept
    ? { paths: kept.map.links.map(({ path }) => path), statesSearched: 0 }
    : route(nodes, routed, (type) => registry.type(type)?.anchors);
  const seen = new Map<string, number>();
  // A line between two ground points is named by the next free `connectionN`, of ids not already taken.
  const taken = new Set([...nodes.map(({ id }) => id), ...document.links.flatMap(({ id }) => (id ? [id] : []))]);
  const connection = () => {
    let n = 1;
    while (taken.has(`connection${n}`)) n++;
    taken.add(`connection${n}`);
    return `connection${n}`;
  };
  const links = document.links.map(
    (
      {
        id,
        from,
        fromPoint,
        operator,
        to,
        point,
        fromSide,
        toSide,
        fromAt,
        toAt,
        via,
        label,
        look,
        color,
        traffic,
        trafficColor,
        trafficOpacity,
        trafficWidth,
        arrowheads,
        startHead,
        endHead,
        startHeadColor,
        endHeadColor,
        arrowSize,
        startHeadSize,
        endHeadSize,
        line,
        outline,
        outlineColor,
        outlineOpacity,
        thickness,
      },
      index,
    ): MapLink => {
      const kind = kindOf(operator.text);
      const pair = `${from.text}>${to?.text ?? ""}`;
      const count = (seen.get(pair) ?? 0) + 1;
      seen.set(pair, count);
      const ground = fromPoint && point;
      return {
        id: id ?? (ground ? connection() : count === 1 ? pair : `${pair}#${count}`),
        ...(fromPoint ? { fromPoint } : { from: from.text }),
        ...(to && { to: to.text }),
        ...(point && { toPoint: point }),
        ...(fromSide && { fromSide }),
        ...(toSide && { toSide }),
        ...(fromAt !== undefined && { fromAt }),
        ...(toAt !== undefined && { toAt }),
        ...(via && { via }),
        style: kind.style,
        arrows: kind.arrows,
        ...headsOf(kind, arrowheads, startHead, endHead),
        ...(startHeadColor && { startHeadColor: startHeadColor.text }),
        ...(endHeadColor && { endHeadColor: endHeadColor.text }),
        ...(arrowheads && { arrowheads }),
        ...(arrowSize && { arrowSize }),
        ...(startHeadSize && { startHeadSize }),
        ...(endHeadSize && { endHeadSize }),
        ...(line && { line }),
        ...(outline && { outline }),
        ...(thickness && { thickness }),
        ...(label && { label: readLabel(label.text) }),
        ...looked(Object.entries(look ?? {}).map(([key, token]) => [key, token.text] as const)),
        ...(color && { color: color.text }),
        ...(traffic && { traffic }),
        ...(trafficWidth && { trafficWidth }),
        ...((trafficColor || trafficOpacity) && {
          trafficStyle: {
            ...(trafficColor && { color: trafficColor.text }),
            ...(trafficOpacity && { opacity: Number(trafficOpacity.text) }),
          },
        }),
        ...((outlineColor || outlineOpacity) && {
          outlineStyle: {
            ...(outlineColor && { color: outlineColor.text }),
            ...(outlineOpacity && { opacity: Number(outlineOpacity.text) }),
          },
        }),
        path: paths[index]!,
      };
    },
  );

  const { header } = document;
  const map: MarinerMap = { version: 1, ...(header && { header: settingsOf(header) }), nodes, links };
  return { map, shifts, anchors, decided, statesSearched };
};
