/**
 * One directional light casting soft shadows, a hemisphere light that keeps the
 * shadows coloured, and an invisible floor to catch the shadows off any platform.
 */
import type { MarinerMap } from "@mariner/core";
import { DirectionalLight, HemisphereLight, Mesh, type Object3D, PlaneGeometry, ShadowMaterial, Vector3 } from "three";

/** Where the light comes from: high up, to the front left of the default view. */
const SUN = new Vector3(-0.35, 1, 0.55).normalize();
/**
 * Shares of a level face's light. They add up to about 1, so that a top face in
 * the open shows the colour as written; `sun` is the shadow strength.
 */
const SHARE = { sun: 0.5, sky: 0.55 };
const SHADOW_MAP = 2048;
const MARGIN = 8;

export const lighting = ({ nodes }: MarinerMap): Object3D[] => {
  const span = (starts: number[], ends: number[]) =>
    starts.length ? [Math.min(...starts), Math.max(...ends)] : [0, 0];
  const [x0, x1] = span(
    nodes.map((n) => n.position.x),
    nodes.map((n) => n.position.x + n.size.width),
  );
  const [z0, z1] = span(
    nodes.map((n) => n.position.y),
    nodes.map((n) => n.position.y + n.size.depth),
  );
  const tall = Math.max(0, ...nodes.map((n) => n.position.z + n.size.height));
  const [width, depth] = [x1! - x0! + 2 * MARGIN, z1! - z0! + 2 * MARGIN];
  const centre = new Vector3((x0! + x1!) / 2, 0, (z0! + z1!) / 2);
  const radius = Math.hypot(width, depth, tall) / 2;

  // Three's lights are in units where a level face lit by intensity π shows its own colour.
  const sun = new DirectionalLight("#ffffff", (Math.PI * SHARE.sun) / SUN.y);
  sun.position
    .copy(SUN)
    .multiplyScalar(2 * radius)
    .add(centre);
  sun.target.position.copy(centre);
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW_MAP, SHADOW_MAP);
  sun.shadow.radius = 3;
  sun.shadow.normalBias = 0.05;
  Object.assign(sun.shadow.camera, {
    left: -radius,
    right: radius,
    top: radius,
    bottom: -radius,
    near: 0,
    far: 4 * radius,
  });
  sun.shadow.camera.updateProjectionMatrix();
  const sky = new HemisphereLight("#ffffff", "#6a5acd", Math.PI * SHARE.sky);

  const floor = new Mesh(new PlaneGeometry(width, depth), new ShadowMaterial({ opacity: 0.35 }));
  floor.rotation.x = -Math.PI / 2;
  // Just under ground level, so cables and platforms never fight with it.
  floor.position.set(centre.x, -0.02, centre.z);
  floor.receiveShadow = true;

  return [sun, sun.target, sky, floor];
};
