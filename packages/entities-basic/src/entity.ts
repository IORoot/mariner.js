import type { EntityType, IconSlot } from "@mariner/core";
import type { Skin } from "./voxels.ts";

/**
 * An entity type and its skin; the type is the size of the model. Links attach mid-side.
 * Pass `{ flips: false }` for a model whose picture doesn't read when tipped (see the flip spec).
 */
export const entity = (skin: Skin, iconSlots: readonly IconSlot[], options: Pick<EntityType, "flips"> = {}) => {
  const type: EntityType = {
    size: { width: skin.layers[0]![0]!.length, depth: skin.layers[0]!.length, height: skin.layers.length },
    colourRoles: ["body", "accent", "light"],
    iconSlots,
    ...options,
  };
  return { type, skin };
};
