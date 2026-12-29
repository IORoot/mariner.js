/**
 * Where two platforms partly overlap, the shared area in a blend of their
 * colours, with its grid and edge. It also hides the two slabs fighting there.
 */
import { getEntityType, isWordsType, type MarinerMap, type MapNode } from "@mariner/core";
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  LineBasicMaterial,
  LineSegments,
  type Material,
  Mesh,
  type Object3D,
  Vector3,
} from "three";

/** Units between grid lines. */
const GRID = 3;

export const isPlatform = (map: MarinerMap, node: MapNode): boolean =>
  Boolean(getEntityType(node.type)?.platform) || map.nodes.some((other) => other.parent === node.id);

/** Whether a Node is flat text, drawn by `words.ts`. One that something has been put in is a Platform like any other. */
export const isWords = (map: MarinerMap, node: MapNode): boolean =>
  isWordsType(getEntityType(node.type)) && node.childCount === undefined && !isPlatform(map, node);

/** Whether a Node is a flat shape, which is drawn at its size rather than stretched to it. */
export const isFlatShape = (map: MarinerMap, node: MapNode): boolean =>
  Boolean(getEntityType(node.type)?.flat) && node.childCount === undefined && !isPlatform(map, node);

/**
 * Whether a Node's Label is written on it, by `words.ts`, instead of floating: a flat shape's is, unless its
 * `text-style` or the diagram's says otherwise. Any other Node's `on-shape` is the standard one.
 */
export const isWrittenOn = (map: MarinerMap, node: MapNode): boolean =>
  isFlatShape(map, node) &&
  (node.look?.style ?? map.header?.look?.style ?? "on-shape") === "on-shape" &&
  getEntityType(node.type)!.flat!(node.size).words !== undefined;

export const platformOverlaps = (
  map: MarinerMap,
  colourOf: (node: MapNode) => string,
  paint: (colour: Color) => Material,
): Object3D[] => {
  const parents = new Map(map.nodes.map((node) => [node.id, node.parent]));
  const inside = (id: string | undefined, of: string): boolean =>
    id !== undefined && (id === of || inside(parents.get(id), of));
  const platforms = map.nodes.filter((node) => node.childCount === undefined && isPlatform(map, node));

  return platforms.flatMap((a, index) =>
    platforms.slice(index + 1).flatMap((b) => {
      if (inside(a.id, b.id) || inside(b.id, a.id)) return [];
      const x = Math.max(a.position.x, b.position.x);
      const z = Math.max(a.position.y, b.position.y);
      const width = Math.min(a.position.x + a.size.width, b.position.x + b.size.width) - x;
      const depth = Math.min(a.position.y + a.size.depth, b.position.y + b.size.depth) - z;
      if (width <= 0 || depth <= 0) return [];
      const top = Math.max(a.position.z + a.size.height, b.position.z + b.size.height) + 0.03;
      const colour = new Color(colourOf(a)).lerp(new Color(colourOf(b)), 0.5);
      const patch = new Mesh(new BoxGeometry(width, 0.06, depth).translate(width / 2, -0.03, depth / 2), paint(colour));
      patch.position.set(x, top, z);
      patch.receiveShadow = true;

      const points: Vector3[] = [];
      const line = (x1: number, z1: number, x2: number, z2: number) =>
        points.push(new Vector3(x1, 0.01, z1), new Vector3(x2, 0.01, z2));
      for (let at = 0; at <= width; at = at < width ? Math.min(width, at + GRID) : at + 1) line(at, 0, at, depth);
      for (let at = 0; at <= depth; at = at < depth ? Math.min(depth, at + GRID) : at + 1) line(0, at, width, at);
      const lines = new LineSegments(
        new BufferGeometry().setFromPoints(points),
        new LineBasicMaterial({ color: colour.clone().multiplyScalar(0.85) }),
      );
      patch.add(lines);
      patch.userData.between = [a.id, b.id];
      // A click goes through to the platform or object there.
      patch.raycast = lines.raycast = () => {};
      return [patch];
    }),
  );
};
