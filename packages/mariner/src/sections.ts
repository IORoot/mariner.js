/**
 * The headings entity types are listed under, wherever they are listed: the one
 * place that says which types are in which section.
 */
import { entityTypeNames } from "@mariner/core";
import { flatShapeNames, primitiveNames } from "@mariner/entities-basic";
import { catalogue, languages } from "@mariner/entities-catalogue";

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
  "C",
  "C#",
  "C++",
  "Dart",
  "Go",
  "Java",
  "JavaScript",
  "Kotlin",
  "Objective-C",
  "PHP",
  "PowerShell",
  "Python",
  "R",
  "Ruby",
  "Rust",
  "Scala",
  "Shell",
  "SQL",
  "Swift",
  "TypeScript",
] as const;

export type SectionName = (typeof SECTION_NAMES)[number];

/** The groups, and the sections each holds. */
const GROUPS: Readonly<Record<SectionGroup, readonly SectionName[]>> = {
  Languages: Object.keys(languages) as SectionName[],
  Providers: ["Azure", "AWS", "Google Cloud"],
};

type Claims = Partial<Record<Exclude<SectionName, "Standard">, readonly string[]>>;

/**
 * The types each section claims: those of the `catalogue` Pack of its name, and
 * the shapes. Types that nothing here claims are in Standard.
 */
const CLAIMED: Claims = {
  ...(Object.fromEntries(
    Object.entries(catalogue).map(([section, { types = {} }]) => [section, Object.keys(types)]),
  ) satisfies Claims),
  Shapes: [...flatShapeNames, ...primitiveNames],
};

/** A panel that holds other sections: the Library lists those sections inside it. */
export type SectionGroup = "Languages" | "Providers";

export interface LibrarySection {
  readonly name: SectionName;
  /** The group it is listed inside, if any. */
  readonly group?: SectionGroup;
  /** The registered entity types in it, in the order they were registered. May be empty. */
  readonly types: readonly string[];
}

/** The group a section is listed inside, if it is in one. */
const groupOf = (name: SectionName): SectionGroup | undefined =>
  (Object.keys(GROUPS) as SectionGroup[]).find((group) => GROUPS[group].includes(name));

/** Every section, in order, with the types registered by now. Each type is in exactly one. */
export const librarySections = (): LibrarySection[] => {
  const registered = entityTypeNames();
  const claimed = new Set(Object.values(CLAIMED).flat());
  return SECTION_NAMES.map((name) => {
    const group = groupOf(name);
    return {
      name,
      ...(group && { group }),
      types: registered.filter((type) =>
        name === "Standard" ? !claimed.has(type) : (CLAIMED[name]?.includes(type) ?? false),
      ),
    };
  });
};
