/** Turning a model a quarter at a time, as a node's `rotate` asks. */
import { getEntityType, type MapNode } from "@mariner/core";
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

/** The size a type's model is made at. A flat shape has none, as it is made at any. */
const modelSize = (type: string) => {
  const { flat, size } = getEntityType(type) ?? {};
  return flat ? undefined : size;
};

/** An object as its type has it, unturned: draw this one, then `scaled` it to `node`. */
export const natural = (node: MapNode): MapNode => {
  const size = modelSize(node.type);
  return size ? { ...node, size } : node;
};

/** `drawn` (sized as `natural(node)`) stretched to the node's own size. Returned as is if they match. */
export const scaled = (node: MapNode, drawn: Object3D): Object3D => {
  const size = modelSize(node.type);
  const { width, depth, height } = node.size;
  if (!size || (size.width === width && size.depth === depth && size.height === height)) return drawn;
  const group = new Group();
  group.add(drawn);
  group.scale.set(width / size.width, height / size.height, depth / size.depth);
  const outer = new Group();
  outer.add(group);
  return outer;
};
