import { expect, test } from "vitest";
import { entityTypeNames, librarySections, registerEntities } from "../src/index.ts";

test("every registered type is in exactly one section, and one that no section claims is in Standard", () => {
  registerEntities({ types: { "host-page-type": { size: { width: 2, depth: 2, height: 2 }, colourRoles: ["body"] } } });

  const sections = librarySections();
  expect(sections.map(({ name }) => name)).toEqual([
    ...["Standard", "Devices", "Shapes", "Connections"],
    ...["Azure", "AWS", "Google Cloud", "Templates", "Software"],
    ...["C", "C#", "C++", "Dart", "Go", "Java", "JavaScript", "Kotlin", "Objective-C", "PHP"],
    ...["PowerShell", "Python", "R", "Ruby", "Rust", "Scala", "Shell", "SQL", "Swift", "TypeScript"],
  ]);
  expect(sections.flatMap(({ types }) => types).sort()).toEqual(entityTypeNames().sort());

  const typesIn = (name: string) => sections.find((section) => section.name === name)!.types;
  expect(typesIn("Standard")).toEqual(expect.arrayContaining(["server", "subnet", "host-page-type"]));
  expect(typesIn("Devices")).toContain("mac-mini");
  expect(typesIn("Shapes")).toEqual(expect.arrayContaining(["square", "cylinder"]));
  expect(sections.filter(({ group }) => group === "Providers").map(({ name }) => name)).toEqual([
    "Azure",
    "AWS",
    "Google Cloud",
  ]);
});
