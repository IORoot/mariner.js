import { describe, expect, it } from "vitest";
import { editSource, parse, registerEntities } from "../src/index.ts";
import { HEADER_SETTINGS, LINK_ATTRIBUTES, NODE_ATTRIBUTES } from "../src/attributes.ts";

const entity = { size: { width: 4, depth: 4, height: 3 }, colourRoles: ["body", "light"] };
registerEntities({ types: { server: entity, vpc: { ...entity, platform: true } } });

/** What stands around the object `a` that an example is written on. */
const AROUND = "server b [at: 0,0]\nvpc q [at: 20,0, size: 12x12]\n";

describe("every node attribute", () => {
  it("is read into the Map, survives an unrelated edit, and goes without a trace", async () => {
    expect(NODE_ATTRIBUTES.length).toBeGreaterThan(20);
    for (const { name, example } of NODE_ATTRIBUTES) {
      const type = example.type ?? "server";
      const bare = `${AROUND}${type} a\n`;
      const source = `${AROUND}${type} a [${example.text}]\n`;
      const map = await parse(source);
      expect(map.nodes.find((node) => node.id === "a"), name).toMatchObject(example.expect);

      const edited = editSource(source, map, { type: "label", id: "b", label: "B" });
      expect(edited, name).toContain(`${type} a [${example.text}]`);

      if (example.remove) expect(editSource(source, map, { ...example.remove, id: "a" }), name).toBe(bare);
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

      if (example.remove) expect(editSource(source, map, { ...example.remove, id: map.links[0]!.id }), name).toBe(links(""));
    }
  });
});

describe("every header setting", () => {
  it("is read into the Map and survives an unrelated edit", async () => {
    expect(HEADER_SETTINGS.length).toBeGreaterThan(5);
    for (const { name, example } of HEADER_SETTINGS) {
      const source = `%%{ ${example.text} }%%\n${AROUND}`;
      const map = await parse(source);
      expect(map.header, name).toMatchObject(example.expect);

      const edited = editSource(source, map, { type: "label", id: "b", label: "B" });
      expect(edited, name).toContain(`%%{ ${example.text} }%%`);
    }
  });
});
