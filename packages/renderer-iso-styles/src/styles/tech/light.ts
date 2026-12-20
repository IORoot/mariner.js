/** A bright studio: soft shadows, and something for the gloss to reflect. */
import type { MarinerMap } from "@mariner/core";
import { lighting } from "@mariner/renderer-iso-lowpoly";
import {
  DataTexture,
  type DirectionalLight,
  EquirectangularReflectionMapping,
  type HemisphereLight,
  LinearFilter,
  type Mesh,
  type ShadowMaterial,
  SRGBColorSpace,
} from "three";

const SIZE = { width: 128, height: 64 };
/** Softboxes: where round the room (0 to 1), how high (0 floor, 1 ceiling), how wide and tall. */
const BOXES = [
  [0.12, 0.72, 0.07, 0.1],
  [0.38, 0.62, 0.04, 0.14],
  [0.66, 0.8, 0.12, 0.06],
  [0.88, 0.6, 0.03, 0.18],
] as const;

let studioSky: DataTexture | undefined;

/** The room round the hardware: pale above, lavender at the sides, with a few bright lamps. */
export const sky = () => {
  if (studioSky) return studioSky;
  const data = new Uint8Array(SIZE.width * SIZE.height * 4);
  for (let y = 0; y < SIZE.height; y++) {
    for (let x = 0; x < SIZE.width; x++) {
      const [u, v] = [(x + 0.5) / SIZE.width, (y + 0.5) / SIZE.height];
      const up = Math.min(1, Math.max(0, (v - 0.3) * 2));
      const lamp = Math.max(0, ...BOXES.map(([bu, bv, w, h]) => 1.6 - Math.hypot((u - bu) / w, (v - bv) / h)));
      const shine = Math.min(1, lamp);
      const base = [118 + 92 * up, 112 + 98 * up, 140 + 84 * up];
      data.set([...base.map((channel) => channel + (255 - channel) * shine), 255], (y * SIZE.width + x) * 4);
    }
  }
  studioSky = new DataTexture(data, SIZE.width, SIZE.height);
  Object.assign(studioSky, {
    mapping: EquirectangularReflectionMapping,
    colorSpace: SRGBColorSpace,
    magFilter: LinearFilter,
    minFilter: LinearFilter,
  });
  studioSky.needsUpdate = true;
  return studioSky;
};

/** The lit styles' usual rig, turned softer, with fainter and more violet shadows. */
export const lights = (map: MarinerMap) => {
  const rig = lighting(map);
  const [sun, , hemisphere, floor] = rig as [DirectionalLight, unknown, HemisphereLight, Mesh];
  sun.intensity *= 0.82;
  sun.shadow.radius = 5;
  sun.shadow.mapSize.set(4096, 4096);
  hemisphere.intensity *= 0.55;
  hemisphere.groundColor.set("#8578c8");
  Object.assign(floor.material as ShadowMaterial, { opacity: 0.2 });
  (floor.material as ShadowMaterial).color.set("#2a2160");
  return rig;
};
