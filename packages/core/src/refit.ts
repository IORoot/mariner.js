/**
 * A renderer may draw an object type on a footprint of its own. The Map it shows
 * is `refit` to those sizes, every object staying centred where it was; the text
 * stays in the types' terms, so what the view asks for is `unfit` back.
 */
import { getEntityType } from "./entities.ts";
import type { MarinerMap, MapNode } from "./map.ts";
import { keepTimings } from "./parse.ts";
import type { LinkShape, NodeSide } from "./renderer.ts";
import { routeAgain } from "./route.ts";
import { turnSize, turnsOf } from "./turn.ts";

export interface StyleSize {
  readonly width: number;
  readonly depth: number;
  /** The type's height if absent. */
  readonly height?: number;
}

/** A style's size for a type, unturned; `undefined` leaves the type's own. */
export type Footprint = (type: string) => StyleSize | undefined;

const resized = (node: MapNode, footprint: Footprint): MapNode => {
  const own = footprint(node.type);
  const type = getEntityType(node.type);
  if (!own || !type || type.platform || node.childCount !== undefined) return node;
  const turns = turnsOf(node);
  const [base, styled] = [turnSize(type.size, turns), turnSize({ ...type.size, ...own }, turns)];
  const size = {
    width: Math.round((node.size.width * styled.width) / base.width),
    depth: Math.round((node.size.depth * styled.depth) / base.depth),
    height: Math.max(1, Math.round((node.size.height * styled.height) / base.height)),
  };
  const position = {
    ...node.position,
    x: node.position.x + Math.floor((node.size.width - size.width) / 2),
    y: node.position.y + Math.floor((node.size.depth - size.depth) / 2),
  };
  return { ...node, size, position };
};

/** `map` with every object on the style's footprint, and the lines routed to match. */
export const refit = (map: MarinerMap, footprint: Footprint): MarinerMap => {
  const parents = new Set(map.nodes.map((node) => node.parent));
  const nodes = map.nodes.map((node) => (parents.has(node.id) ? node : resized(node, footprint)));
  if (nodes.every((node, i) => node === map.nodes[i])) return map;
  const { paths, statesSearched } = routeAgain(nodes, map.links);
  const result = { ...map, nodes, links: map.links.map((link, i) => ({ ...link, path: paths[i]! })) };
  keepTimings(map, result, statesSearched);
  return result;
};

/** A line reshaped on the refitted Map, in the terms of the Map it came from. */
export const unfit = (shape: LinkShape, map: MarinerMap, fitted: MarinerMap): LinkShape => {
  const link = map.links.find((one) => one.id === shape.id);
  if (!link) return shape;
  const offset = (end: string | undefined, side: NodeSide | undefined, at: number | undefined) => {
    const [was, now] = [map, fitted].map(({ nodes }) => nodes.find((node) => node.id === end));
    if (at === undefined || !side || !was || !now) return at;
    const [axis, length] = side === "left" || side === "right" ? (["y", "depth"] as const) : (["x", "width"] as const);
    return Math.max(0, Math.min(was.size[length], at + now.position[axis] - was.position[axis]));
  };
  const fromEnd = shape.from === undefined ? link.from : typeof shape.from === "string" ? shape.from : undefined;
  const fromAt = offset(fromEnd, shape.fromSide, shape.fromAt);
  const toAt = offset(typeof shape.to === "string" ? shape.to : link.to, shape.toSide, shape.toAt);
  return { ...shape, ...(fromAt !== undefined && { fromAt }), ...(toAt !== undefined && { toAt }) };
};
