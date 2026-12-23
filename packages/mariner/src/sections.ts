/**
 * The headings entity types are listed under, wherever they are listed: the one
 * place that says which types are in which section.
 */
import { entityTypeNames } from "@mariner/core";
import { primitiveNames } from "@mariner/entities-basic";
import { catalogue } from "@mariner/entities-catalogue";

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
  "Software",
  "JavaScript",
  "Python",
  "Java",
  "PHP",
  "C#",
  "TypeScript",
  "C++",
  "Ruby",
  "C",
  "Swift",
  "Go",
  "R",
  "Shell",
  "Kotlin",
  "Scala",
  "PowerShell",
  "Dart",
  "Objective-C",
  "Rust",
  "SQL",
] as const;

export type SectionName = (typeof SECTION_NAMES)[number];

type Claims = Partial<Record<Exclude<SectionName, "Standard">, readonly string[]>>;

/**
 * The types each section claims: those of the `catalogue` Pack of its name, and
 * the shapes. Types that nothing here claims are in Standard.
 */
const CLAIMED: Claims = {
  ...(Object.fromEntries(
    Object.entries(catalogue).map(([section, { types = {} }]) => [section, Object.keys(types)]),
  ) satisfies Claims),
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
