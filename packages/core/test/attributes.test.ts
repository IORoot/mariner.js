import { describe, expect, it } from "vitest";
import { editSource, parse, registerEntities } from "../src/index.ts";
import { HEADER_SETTINGS, LINK_ATTRIBUTES, NODE_ATTRIBUTES } from "../src/attributes.ts";

const entity = { size: { width: 4, depth: 4, height: 3 }, colourRoles: ["body", "light"] };
registerEntities({ types: { server: entity, vpc: { ...entity, platform: true } } });

/** What stands around the object `a` that an example is written on. */
const AROUND = "server b [at: 0,0]\nvpc q [at: 20,0, size: 12x12]\n";

/** Takes the example away, or says why nothing does: a new attribute must do one of the two. */
const removal = <R>(name: string, example: { remove?: R; noRemoval?: string }): R | undefined => {
  expect(
    Boolean(example.remove) !== Boolean(example.noRemoval),
    `${name} needs either "remove" or "noRemoval", not both`,
  ).toBe(true);
  return example.remove;
};

describe("every node attribute", () => {
  it("is read into the Map, survives an unrelated edit, and goes without a trace", async () => {
    expect(NODE_ATTRIBUTES.length).toBeGreaterThan(20);
    for (const { name, example } of NODE_ATTRIBUTES) {
      const type = example.type ?? "server";
      const bare = `${AROUND}${type} a${example.left ? ` [${example.left}]` : ""}\n`;
      const source = `${AROUND}${type} a [${example.text}]\n`;
      const map = await parse(source);
      expect(
        map.nodes.find((node) => node.id === "a"),
        name,
      ).toMatchObject(example.expect);

      const edited = editSource(source, map, { type: "label", id: "b", label: "B" });
      expect(edited, name).toContain(`${type} a [${example.text}]`);

      const remove = removal(name, example);
      if (remove) expect(editSource(source, map, { ...remove, id: "a" }), name).toBe(bare);
    }
  });
});

describe("every link attribute", () => {
  it("is read into the Map, survives an unrelated edit, and goes without a trace", async () => {
    expect(LINK_ATTRIBUTES.length).toBeGreaterThan(5);
    for (const { name, example } of LINK_ATTRIBUTES) {
      const links = (text: string) => `server a [at: 8,0]\n${AROUND}a --> b${text}\n`;
      const source = links(` [${example.text}]`);
      const map = await parse(source);
      expect(map.links[0], name).toMatchObject(example.expect);

      const edited = editSource(source, map, { type: "label", id: "b", label: "B" });
      expect(edited, name).toContain(`a --> b [${example.text}]`);

      const remove = removal(name, example);
      if (remove) expect(editSource(source, map, { ...remove, id: map.links[0]!.id }), name).toBe(links(""));
    }
  });
});

describe("arrow size and thickness", () => {
  it("reads a number of units or an old word, and refuses anything else above 0 up to 5", async () => {
    const link = async (text: string) => (await parse(`server a [at: 8,0]\n${AROUND}a --> b [${text}]\n`)).links[0];
    expect(await link("arrowSize: small, thickness: thick")).toMatchObject({ arrowSize: 1.05, thickness: 0.5 });
    expect(await link("arrowSize: 5, thickness: 0.4")).toMatchObject({ arrowSize: 5, thickness: 0.4 });
    for (const bad of ["arrowSize: 0", "arrowSize: 5.5", "thickness: -1", "thickness: huge"]) {
      await expect(parse(`server a [at: 8,0]\n${AROUND}a --> b [${bad}]\n`), bad).rejects.toThrow("from 0 to 5");
    }
  });
});

describe("every header setting", () => {
  it("is read into the Map, survives an unrelated edit, and goes without a trace", async () => {
    expect(HEADER_SETTINGS.length).toBeGreaterThan(5);
    for (const { name, example } of HEADER_SETTINGS) {
      const source = `%%{ ${example.text} }%%\n${AROUND}`;
      const map = await parse(source);
      expect(map.header, name).toMatchObject(example.expect);

      const edited = editSource(source, map, { type: "label", id: "b", label: "B" });
      expect(edited, name).toContain(`%%{ ${example.text} }%%`);

      const remove = removal(name, example);
      if (remove) expect(editSource(source, map, remove), name).toBe(AROUND);
    }
  });
});
