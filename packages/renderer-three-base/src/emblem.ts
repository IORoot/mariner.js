/**
 * An emblem: the model of a type that `holds`, small, on the platform it becomes
 * with nodes in it. It stands in the top right corner as seen from above, and
 * turns with the platform. Nothing makes room for it.
 */
import { getEntityType, type MapNode } from "@mariner/core";
import { Group, type Object3D } from "three";
import { turned } from "./turned.ts";

/** The most of the platform's shorter side it takes, and of the block of a collapsed one. */
const SHARE = { open: 0.4, closed: 0.9 };
/** The most of its full size it is drawn at. */
const LARGEST = 0.6;
/** Units from the platform's edges. */
const MARGIN = 0.5;

/** The node to draw as a platform's emblem, at its type's own size and unturned; nothing if the type has no emblem. */
export const emblemOf = (platform: MapNode): MapNode | undefined => {
  const type = getEntityType(platform.type);
  if (!type?.holds || type.emblem === false) return undefined;
  const { rotate: _, childCount: __, ...rest } = platform;
  return { ...rest, size: type.size };
};

/** `drawn`, a model from its own corner at its type's size, put in its place on `platform`, whose corner is the origin. */
export const emblem = (platform: MapNode, drawn: Object3D): Object3D => {
  const { width, depth, height } = getEntityType(platform.type)!.size;
  const closed = platform.childCount !== undefined;
  const margin = closed ? 0.1 : MARGIN;
  const room = Math.min(platform.size.width, platform.size.depth) * SHARE[closed ? "closed" : "open"];
  const scale = Math.min(LARGEST, room / Math.max(width, depth));
  const [across, deep] = (platform.rotate ?? 0) % 180 ? [depth * scale, width * scale] : [width * scale, depth * scale];

  const model = new Group();
  model.add(drawn);
  model.scale.setScalar(scale);
  const placed = new Group();
  placed.add(turned({ ...platform, size: { width: across, depth: deep, height: height * scale } }, model));
  const turn = platform.rotate ?? 0;
  placed.position.set(
    turn < 180 ? platform.size.width - across - margin : margin,
    platform.size.height,
    turn === 90 || turn === 180 ? platform.size.depth - deep - margin : margin,
  );
  placed.userData.emblem = true;
  return placed;
};
