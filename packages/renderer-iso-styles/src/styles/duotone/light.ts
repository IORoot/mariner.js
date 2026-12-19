/**
 * A hard-edged sun and a tinted ambient, shared out so that a level face in the
 * open shows its colour exactly, and one in shade leans warm rather than grey.
 */
import type { InfraMap } from "@infrastructuremap/core";
import { lighting } from "@infrastructuremap/renderer-iso-lowpoly";
import { AmbientLight, Color, type DirectionalLight, type Mesh, type Object3D, type ShadowMaterial, Vector3 } from "three";

/** High up to the left, a little to the front: shadows fall back and to the right. */
const SUN = new Vector3(-0.55, 0.9, 0.3).normalize();

export interface Shade {
  /** How much of each of red, green and blue is left in the shade, in linear light. */
  readonly ambient: readonly [number, number, number];
  /** What the shadows on the ground lean towards, and how far. */
  readonly ground: string;
  readonly strength: number;
}

export const lights = (map: InfraMap, { ambient, ground, strength }: Shade): Object3D[] => {
  const [sun, target, hemisphere, floor] = lighting(map) as [DirectionalLight, Object3D, Object3D, Mesh];
  hemisphere.removeFromParent();
  const reach = sun.position.distanceTo(target.position);
  sun.position.copy(SUN).multiplyScalar(reach).add(target.position);
  const [r, g, b] = ambient;
  // Three's lights are in units where a level face lit by intensity π shows its own colour.
  sun.color = new Color().setRGB(1 - r, 1 - g, 1 - b);
  sun.intensity = Math.PI / SUN.y;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.radius = 2.5;
  const fill = new AmbientLight(new Color().setRGB(r, g, b), Math.PI);
  const shadow = floor.material as ShadowMaterial;
  shadow.color.set(ground);
  shadow.opacity = strength;
  return [sun, target, fill, floor];
};
