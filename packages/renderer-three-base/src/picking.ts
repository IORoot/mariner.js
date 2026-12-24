/** Which element of the Map is drawn under a point of the view. */
import type { ElementRef, Location } from "@mariner/core";
import { type Camera, type Mesh, type Object3D, Plane, Raycaster, type Vector2, Vector3 } from "three";

/** The element an object draws: its own `userData.ref` or its nearest ancestor's. */
export const refOf = (object: Object3D | null): ElementRef | null => {
  for (; object; object = object.parent) {
    if (object.userData.ref) return object.userData.ref as ElementRef;
  }
  return null;
};

const raycaster = new Raycaster();
// Flat text is on a layer of its own.
raycaster.layers.enableAll();

/**
 * `pointer` is in normalised device coordinates of the canvas, so the
 * resolution the scene is rendered at makes no difference.
 */
export const pickRef = (content: Object3D, camera: Camera, pointer: Vector2): ElementRef | null => {
  return refOf(solidHits(content, camera, pointer)[0]?.object ?? null);
};

/** Solid faces only, nearest first: Three treats lines as a whole unit thick. */
const solidHits = (content: Object3D, camera: Camera, pointer: Vector2) => {
  raycaster.setFromCamera(pointer, camera);
  return raycaster.intersectObject(content).filter(({ object }) => (object as Mesh).isMesh);
};

/** The point of the diagram drawn under `pointer`, if anything is. */
export const pickPoint = (content: Object3D, camera: Camera, pointer: Vector2): Vector3 | undefined =>
  solidHits(content, camera, pointer)[0]?.point;

const GROUND = new Plane(new Vector3(0, 1, 0), 0);

/**
 * The node under `pointer` (looking past links) and the ground-plane spot there:
 * on top of whatever it is, or on the floor over the background.
 */
export const locatePoint = (content: Object3D, camera: Camera, pointer: Vector2): Location | undefined => {
  const hit = solidHits(content, camera, pointer).find(({ object }) => refOf(object)?.kind === "node");
  const point = hit?.point ?? raycaster.ray.intersectPlane(GROUND, new Vector3());
  // Map x, y are three x, z.
  return point ? { ...(hit && { node: refOf(hit.object)!.id }), x: point.x, y: point.z } : undefined;
};
