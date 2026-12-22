/**
 * The headings entity types are listed under, wherever they are listed: the one
 * place that says which types are in which section.
 */
import { entityTypeNames } from "@mariner/core";
import { primitiveNames } from "@mariner/entities-basic";

/** In the order they are shown. Connections and Templates hold no entity types: the playground's Library fills them. */
const SECTION_NAMES = [
  "Standard",
  "Devices",
  "Shapes",
  "Connections",
  "Azure",
  "AWS",
  "Google Cloud",
  "Templates",
] as const;

export type SectionName = (typeof SECTION_NAMES)[number];

/**
 * The types each section claims. To put a new Pack's types in one, add its line
 * here, e.g. `Devices: Object.keys(deviceEntities.types ?? {})`. Types that
 * nothing here claims are in Standard.
 */
const CLAIMED: Partial<Record<Exclude<SectionName, "Standard">, readonly string[]>> = {
  Shapes: primitiveNames,
};

export interface LibrarySection {
  readonly name: SectionName;
  /** The registered entity types in it, in the order they were registered. May be empty. */
  readonly types: readonly string[];
}

/** Every section, in order, with the types registered by now. Each type is in exactly one. */
export const librarySections = (): LibrarySection[] => {
  const registered = entityTypeNames();
  const claimed = new Set(Object.values(CLAIMED).flat());
  return SECTION_NAMES.map((name) => ({
    name,
    types: registered.filter((type) =>
      name === "Standard" ? !claimed.has(type) : (CLAIMED[name]?.includes(type) ?? false),
    ),
  }));
};
