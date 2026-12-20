/**
 * What a Map looks like with some containers collapsed: each becomes a single
 * block in the middle of where its platform was, and everything else stays put,
 * so nothing jumps about. Links are routed again, to the block's edge.
 */
import { getEntityType } from "./entities.ts";
import type { MapLink, MarinerMap, MapNode } from "./map.ts";
import { keepTimings } from "./parse.ts";
import { route } from "./route.ts";

/** About the size of an entity. */
const BLOCK = { width: 4, depth: 4, height: 3 };

const block = (container: MapNode, childCount: number): MapNode => {
  const { position, size } = container;
  const [width, depth] = [Math.min(BLOCK.width, size.width), Math.min(BLOCK.depth, size.depth)];
  return {
    ...container,
    position: {
      x: position.x + Math.floor((size.width - width) / 2),
      y: position.y + Math.floor((size.depth - depth) / 2),
      z: position.z,
    },
    size: { width, depth, height: BLOCK.height },
    childCount,
  };
};

/** Ids of nodes with nothing in them are ignored. */
export const collapse = (map: MarinerMap, collapsed: readonly string[]): MarinerMap => {
  const childCounts = new Map<string, number>();
  for (const { parent } of map.nodes) {
    if (parent !== undefined) childCounts.set(parent, (childCounts.get(parent) ?? 0) + 1);
  }
  const closed = new Set(collapsed.filter((id) => childCounts.has(id)));
  if (closed.size === 0) return map;

  /** Id of a node in or at a collapsed container to that of the outermost one. */
  const standIn = new Map<string, string>();
  // A container comes before its contents.
  for (const { id, parent } of map.nodes) {
    const outer = parent === undefined ? undefined : standIn.get(parent);
    if (outer !== undefined) standIn.set(id, outer);
    else if (closed.has(id)) standIn.set(id, id);
  }

  const nodes = map.nodes
    .filter(({ id }) => (standIn.get(id) ?? id) === id)
    .map((node) => (standIn.has(node.id) ? block(node, childCounts.get(node.id)!) : node));
  const links = map.links.flatMap((link): MapLink[] => {
    const from = link.from === undefined ? undefined : (standIn.get(link.from) ?? link.from);
    const to = link.to === undefined ? undefined : (standIn.get(link.to) ?? link.to);
    if (from === link.from && to === link.to) return [link];
    // A route shaped for what is now hidden no longer fits: it finds its own.
    const { fromSide, toSide, fromAt, toAt, via, ...rest } = link;
    // Both ends inside one block: nothing to see.
    if (from !== undefined && from === to) return [];
    return [{ ...rest, ...(from !== undefined && { from }), ...(to !== undefined && { to }) }];
  });
  const paths = route(nodes, links, (type) => getEntityType(type)?.anchors);

  const result = { ...map, nodes, links: links.map((link, index) => ({ ...link, path: paths[index]! })) };
  keepTimings(map, result);
  return result;
};
