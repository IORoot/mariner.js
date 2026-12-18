/** Which element of the Map is drawn under a point of the view. */
import type { ElementRef } from "@infrastructuremap/core";
import { type Camera, type Mesh, type Object3D, Raycaster, type Vector2 } from "three";

/** The element an object draws: its own `userData.ref` or its nearest ancestor's. */
export const refOf = (object: Object3D | null): ElementRef | null => {
  for (; object; object = object.parent) {
    if (object.userData.ref) return object.userData.ref as ElementRef;
  }
  return null;
};

const raycaster = new Raycaster();

/**
 * `pointer` is in normalised device coordinates of the canvas, so the
 * resolution the scene is rendered at makes no difference.
 */
export const pickRef = (content: Object3D, camera: Camera, pointer: Vector2): ElementRef | null => {
  raycaster.setFromCamera(pointer, camera);
  // Solid faces only: Three treats lines as a whole unit thick.
  const hit = raycaster.intersectObject(content).find(({ object }) => (object as Mesh).isMesh);
  return refOf(hit?.object ?? null);
};
