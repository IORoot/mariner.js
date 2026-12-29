/**
 * Plain shapes, for whatever has no entity of its own. These are their voxel
 * skins; the smoother renderers build them from renderer-three-base's geometry.
 */
import type { EntityType } from "@mariner/core";
import { voxels } from "./voxels.ts";

/**
 * A shape as the units it fills: `x`, `y` (back to front) and `z` (up) run from
 * -1 to 1 across it, at each unit's middle. `flips: false` keeps it upright in the Top view's Flip.
 */
const shape = (
  width: number,
  depth: number,
  height: number,
  filled: (x: number, y: number, z: number) => boolean,
  options: Pick<EntityType, "flips"> = {},
) => {
  const type: EntityType = { size: { width, depth, height }, colourRoles: ["body"], ...options };
  const at = (n: number, of: number) => ((n + 0.5) / of) * 2 - 1;
  const skin = voxels(width, depth, height)
    .paint("b", [0, width - 1], [0, depth - 1], [0, height - 1], (x, y, z) =>
      filled(at(x, width), at(y, depth), at(z, height)),
    )
    .skin();
  // One role, where the brush names all three.
  return { type, skin: { ...skin, colours: { b: "body" } } };
};

/** How much of its width a shape that narrows upwards still has at `z`. */
const taper = (z: number) => (1 - z) / 2 + 0.15;

export const primitives = {
  square: shape(6, 6, 6, () => true),
  rectangle: shape(10, 6, 4, () => true),
  sphere: shape(7, 7, 7, (x, y, z) => x * x + y * y + z * z <= 1.1),
  triangle: shape(9, 4, 7, (x, _, z) => Math.abs(x) <= taper(z)),
  diamond: shape(7, 7, 9, (x, y, z) => Math.max(Math.abs(x), Math.abs(y)) + Math.abs(z) <= 1.15),
  torus: shape(10, 10, 2, (x, y) => x * x + y * y <= 1.05 && x * x + y * y >= 0.25, { flips: false }),
  cylinder: shape(7, 7, 7, (x, y) => x * x + y * y <= 1.05, { flips: false }),
  tube: shape(7, 7, 7, (x, y) => x * x + y * y <= 1.05 && x * x + y * y >= 0.3, { flips: false }),
  cone: shape(7, 7, 8, (x, y, z) => Math.hypot(x, y) <= taper(z)),
  pyramid: shape(9, 9, 6, (x, y, z) => Math.max(Math.abs(x), Math.abs(y)) <= taper(z), { flips: false }),
  wedge: shape(8, 6, 5, (x, _, z) => (x + 1) / 2 <= taper(z), { flips: false }),
};

/** The solids. The Library lists `flatShapes` before them. */
export const primitiveNames: readonly string[] = Object.keys(primitives);
