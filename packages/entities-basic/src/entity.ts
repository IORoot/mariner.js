import type { EntityType, IconSlot } from "@infrastructuremap/core";
import type { Skin } from "./voxels.ts";

/** An entity type and its skin; the type is the size of the model. Links attach mid-side. */
export const entity = (skin: Skin, iconSlots: readonly IconSlot[]) => {
  const type: EntityType = {
    size: { width: skin.layers[0]![0]!.length, depth: skin.layers[0]!.length, height: skin.layers.length },
    colourRoles: ["body", "accent", "light"],
    iconSlots,
  };
  return { type, skin };
};
