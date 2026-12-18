/**
 * `[walls]`: low walls on the two sides of a platform farthest from the camera,
 * so that they never hide what is on it. They stand just inside its edges,
 * within the container's padding, and move round it as the camera spins.
 */
import type { Size } from "@infrastructuremap/core";
import { type Camera, type Object3D, Vector3 } from "three";

/** In units; `height` is above the platform's floor. */
export const WALL = { height: 1.5, thickness: 0.4 };

/**
 * Two walls for a platform of this size, to be added to its mesh. `make` draws
 * one of `length` units running along `along`, from the origin.
 */
export const walls = ({ width, depth, height }: Size, make: (along: "x" | "z", length: number) => Object3D) => {
  const back = make("x", width);
  // Stops short of the wall along x, so that the two don't overlap in the corner.
  const side = make("z", depth - WALL.thickness);
  back.userData.place = (view: Vector3) => {
    back.position.set(0, height, view.z < 0 ? 0 : depth - WALL.thickness);
    side.position.set(view.x < 0 ? 0 : width - WALL.thickness, height, view.z < 0 ? WALL.thickness : 0);
  };
  return [back, side] as const;
};

const view = new Vector3();

/** Moves every wall under `scene` to the far sides of its platform. Call before drawing. */
export const placeWalls = (scene: Object3D, camera: Camera) => {
  camera.getWorldDirection(view);
  scene.traverse((object) => (object.userData.place as ((view: Vector3) => void) | undefined)?.(view));
};
