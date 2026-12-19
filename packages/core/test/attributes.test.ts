import { describe, expect, it } from "vitest";
import { editSource, parse, registerEntities } from "../src/index.ts";
import { NODE_ATTRIBUTES } from "../src/attributes.ts";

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
