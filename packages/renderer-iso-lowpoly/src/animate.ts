/**
 * What the named parts of a model do. A part is any object in a skin named
 * `<kind>:<name>`, e.g. `led:status` or `fan:rear`; its kind picks the motion.
 */
import type { Animate } from "@infrastructuremap/renderer-three-base";
import type { Mesh, MeshBasicMaterial, Object3D } from "three";

/** `phase`, 0 to 1, keeps the parts of one kind out of step. */
type Kind = (part: Object3D, phase: number) => Animate;

const fraction = (n: number) => n - Math.floor(n);

/** Turns about `userData.axis`, default the upright one. */
const turn =
  (radiansPerSecond: number): Kind =>
  (part, phase) => {
    const axis = (part.userData.axis ?? "y") as "x" | "y" | "z";
    const rest = part.rotation[axis];
    return (t) => void (part.rotation[axis] = rest + radiansPerSecond * t + phase);
  };

const KINDS: Readonly<Record<string, Kind>> = {
  /** Blinks: showing for most of each `userData.period` seconds. */
  led: (part, phase) => {
    const period = (part.userData.period ?? 1.4) as number;
    return (t) => void (part.visible = fraction(t / period + phase) < 0.6);
  },
  fan: turn(7),
  dish: turn(0.9),
  /** Scrolls the texture, which every copy of the model shares, so no phase. */
  screen: (part) => (t) => {
    const map = ((part as Mesh).material as MeshBasicMaterial | undefined)?.map;
    if (map) map.offset.y = fraction(t / 4);
  },
  /** Floats up and down, `userData.amplitude` units either way. */
  bob: (part, phase) => {
    const rest = part.position.y;
    const amplitude = (part.userData.amplitude ?? 0.2) as number;
    return (t) => void (part.position.y = rest + amplitude * Math.sin(2 * Math.PI * (t / 3 + phase)));
  },
};

/** Sets `userData.animate` on each named part; `seed` puts one model out of step with the next. */
export const animateParts = (model: Object3D, seed: number) => {
  let count = 0;
  model.traverse((part) => {
    const [kind, name] = part.name.split(":");
    if (name === undefined || !Object.hasOwn(KINDS, kind!)) return;
    part.userData.animate = KINDS[kind!]!(part, fraction(seed * 0.618 + count++ * 0.37));
  });
};
