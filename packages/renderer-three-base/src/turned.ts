/** Turning a model a quarter at a time, as a node's `rotate` asks. */
import type { MapNode } from "@infrastructuremap/core";
import { Group, type Object3D } from "three";

/** The node with its footprint as it was before turning: draw this one, then `turned` it. */
export const unturned = (node: MapNode): MapNode =>
  (node.rotate ?? 0) % 180 === 0
    ? node
    : { ...node, size: { width: node.size.depth, depth: node.size.width, height: node.size.height } };

/**
 * `drawn` (from its own corner, sized as `unturned(node)`) turned clockwise from
 * above, still from the corner of its footprint. Returned as is if not turned.
 */
export const turned = (node: MapNode, drawn: Object3D): Object3D => {
  if (!node.rotate) return drawn;
  const { width, depth } = node.size;
  drawn.rotation.y = (-node.rotate * Math.PI) / 180;
  drawn.position.set(node.rotate === 270 ? 0 : width, 0, node.rotate === 90 ? 0 : depth);
  const group = new Group();
  group.add(drawn);
  return group;
};
