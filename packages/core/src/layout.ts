import { nodeFields, STALE_AFTER } from "./attributes.ts";
import { lookOf, readLabel } from "./look.ts";
import ELK, { type ElkNode } from "elkjs/lib/elk.bundled.js";
import type { Registry } from "./entities.ts";
import type { MarinerMap, MapHeader, MapLink, MapNode } from "./map.ts";
import { place, type Resting } from "./place.ts";
import { route, unitsIn } from "./route.ts";
import { turnRect, turnSize, turnsOf } from "./turn.ts";
import {
  connectionsOf,
  isRefEnd,
  type Document,
  type LinkOperator,
  type LinkStatement,
  type NodeStatement,
  type Offset,
  type Token,
} from "./syntax.ts";

const LINK_KINDS: Record<LinkOperator, Pick<MapLink, "style" | "arrows">> = {
  "-->": { style: "solid", arrows: "forward" },
  "<-->": { style: "solid", arrows: "both" },
  "---": { style: "solid", arrows: "none" },
  "-.->": { style: "dashed", arrows: "forward" },
  "==>": { style: "thick", arrows: "forward" },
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
const FLAT_OPTIONS = { ...OPTIONS, "elk.layered.considerModelOrder.strategy": "NODES_AND_EDGES" };

/** elk doesn't hand spacing down to a container's contents, so each one gets it all again. */
const CONTAINER_OPTIONS = { ...OPTIONS, "elk.padding": "[top=4,left=4,bottom=4,right=4]" };

/** What went into a Map's positions that the Map itself doesn't say. */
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

const textsOf = (tokens: Readonly<Record<string, Token>>) =>
  Object.fromEntries(Object.entries(tokens).map(([key, token]) => [key, token.text]));

const settingsOf = ({
  renderer,
  camera,
  look,
  [STALE_AFTER]: staleAfter,
}: NonNullable<Document["header"]>): MapHeader => ({
  ...(look && looked(Object.entries(look).map(([key, token]) => [key, token.text] as const))),
  ...(renderer && { renderer: renderer.text }),
  ...(camera && { camera: camera.value }),
  ...(staleAfter && { staleAfter: Number(staleAfter.text) }),
});

/**
 * Where elkjs puts each entity (a node with nothing in it), snapped to whole
 * units, then moved as the Source says. Containers are sized from their contents
 * rather than taken from elk.
 */
const placeNodes = async ({ nodes, links }: Document, registry: Registry, previous?: Previous) => {
  // The parser has already rejected types that aren't registered.
  const sizeOf = new Map(
    nodes.map(({ id, type, placement }) => {
      const { size: own, platform } = registry.type(type.text)!;
      const written = { ...own, ...placement.size };
      // A resized object keeps its proportions upwards; a platform is just a slab.
      if (placement.size && !platform && !nodes.some((node) => node.parent === id.text)) {
        written.height = Math.max(
          1,
          Math.round(own.height * Math.min(written.width / own.width, written.depth / own.depth)),
        );
      }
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
    edges: links.flatMap(({ from, fromPoint, fromUnits, to, toUnits }, index) =>
      to && !fromPoint && !isRefEnd(from.text, fromUnits) && !isRefEnd(to.text, toUnits)
        ? [{ id: `${index}`, sources: [from.text], targets: [to.text] }]
        : [],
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

  const { boxes, shifts, anchors } = place(nodes, corners, sizeOf, previous && restingPlaces(previous));

  // Keys go in this order, so the Map's raw JSON reads the same as it always has.
  const only = (fields: Partial<MapNode>, keys: (keyof MapNode)[]) =>
    Object.fromEntries(keys.filter((key) => key in fields).map((key) => [key, fields[key]]));
  const placed: MapNode[] = nodes.map((node) => {
    const fields = nodeFields(node);
    return {
      id: node.id.text,
      type: node.type.text,
      ...(node.label && { label: readLabel(node.label.text) }),
      ...only(fields, ["look"]),
      ...(node.parent !== undefined && { parent: node.parent }),
      ...only(fields, ["colors", "opacity"]),
      ...boxes.get(node.id.text)!,
      ...only(fields, ["icons", "collapsed", "alsoIn"]),
    };
  });
  return { nodes: placed, shifts, anchors };
};

/** The `look` of a node or link, given its label attributes as written. */
const looked = (written: readonly (readonly [string, string])[]) => {
  const look = lookOf(Object.fromEntries(written));
  return look && { look };
};

/** Places the nodes, then routes the links between them. */
export const layout = async (document: Document, registry: Registry, previous?: Previous) => {
  const { nodes, shifts, anchors } = await placeNodes(document, registry, previous);

  const connections = connectionsOf(document.links);
  const ids = connections.ids;
  // A connection end that names another connection is written as that connection's id.
  const endOf = (text: string, named: number | undefined) => (named === undefined ? text : ids[named]!);
  // A link starts at a point, or at the node or connection it names.
  const startOf = (link: LinkStatement, index: number) =>
    link.fromPoint ? { fromPoint: link.fromPoint } : { from: endOf(link.from.text, connections.from[index]) };

  // elk's own edge routes don't survive snapping or manual placement, so ours replace them.
  const paths = route(
    nodes,
    document.links.map(({ to, toUnits, point, fromSide, toSide, fromAt, toAt, fromUnits, via }, index) => ({
      id: ids[index]!,
      ...startOf(document.links[index]!, index),
      ...(to && { to: endOf(to.text, connections.to[index]) }),
      ...(toUnits !== undefined && { toUnits }),
      ...(point && { toPoint: point }),
      ...(fromSide && { fromSide }),
      ...(toSide && { toSide }),
      ...(fromAt !== undefined && { fromAt }),
      ...(toAt !== undefined && { toAt }),
      ...(fromUnits !== undefined && { fromUnits }),
      ...(via && { via }),
    })),
    (type) => registry.type(type)?.anchors,
  );
  // A branch starts, and a merge ends, only on a unit its parent's path has: nothing is clamped to the end.
  const beyondEnd = document.links.flatMap((link, index) =>
    [
      { end: link.from, units: link.fromUnits, parent: connections.from[index] },
      { end: link.to, units: link.toUnits, parent: connections.to[index] },
    ].flatMap(({ end, units, parent }) =>
      end && units !== undefined && parent !== undefined && units > unitsIn(paths[parent]!)
        ? [{ end, units, parent }]
        : [],
    ),
  )[0];
  const links = document.links.map(
    (
      {
        to,
        point,
        fromSide,
        toSide,
        fromAt,
        toAt,
        fromUnits,
        toUnits,
        via,
        label,
        look,
        color,
        traffic,
        trafficColor,
        trafficOpacity,
      },
      index,
    ): MapLink => {
      return {
        id: ids[index]!,
        ...startOf(document.links[index]!, index),
        ...(to && { to: endOf(to.text, connections.to[index]) }),
        ...(point && { toPoint: point }),
        ...(fromSide && { fromSide }),
        ...(toSide && { toSide }),
        ...(fromAt !== undefined && { fromAt }),
        ...(toAt !== undefined && { toAt }),
        ...(fromUnits !== undefined && { fromUnits }),
        ...(toUnits !== undefined && { toUnits }),
        ...(via && { via }),
        ...LINK_KINDS[document.links[index]!.operator.text],
        ...(label && { label: readLabel(label.text) }),
        ...looked(Object.entries(look ?? {}).map(([key, token]) => [key, token.text] as const)),
        ...(color && { color: color.text }),
        ...(traffic && { traffic }),
        ...((trafficColor || trafficOpacity) && {
          trafficStyle: {
            ...(trafficColor && { color: trafficColor.text }),
            ...(trafficOpacity && { opacity: Number(trafficOpacity.text) }),
          },
        }),
        path: paths[index]!,
      };
    },
  );

  const { header } = document;
  const map: MarinerMap = { version: 1, ...(header && { header: settingsOf(header) }), nodes, links };
  const outside = beyondEnd && {
    at: beyondEnd.end.start,
    message: `Position ${beyondEnd.units} is past the end of connection "${beyondEnd.end.text}" (${unitsIn(paths[beyondEnd.parent]!)} units)`,
  };
  return { map, shifts, anchors, positionError: outside };
};
