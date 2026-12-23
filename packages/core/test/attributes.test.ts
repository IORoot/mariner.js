import { describe, expect, it } from "vitest";
import { editSource, parse, registerEntities } from "../src/index.ts";
import { linkLook } from "../src/link-look.ts";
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

describe("line units", () => {
  it("uses the requested defaults and reads traffic width in units", async () => {
    const source = `server a [at: 8,0]\n${AROUND}a --> b\n`;
    const plain = (await parse(source)).links[0]!;
    expect(linkLook(plain)).toMatchObject({ arrowSize: 0.5, thickness: 0.1 });

    const text = source.replace("a --> b", "a --> b [traffic-width: 0.4]");
    const map = await parse(text);
    expect(map.links[0]).toMatchObject({ trafficWidth: 0.4 });
    expect(editSource(text, map, { type: "restyle", id: "a>b", trafficWidth: "" })).toBe(source);
    expect(() => editSource(text, map, { type: "restyle", id: "a>b", trafficWidth: 0 })).toThrow("traffic-width");
    const thick = await parse(source.replace("a --> b", "a ==> b"));
    expect(linkLook(thick.links[0]!)).toMatchObject({ arrowSize: 0.5, thickness: 0.5 });
    const words = await parse(source.replace("a --> b", "a --> b [arrowSize: medium, thickness: normal]"));
    expect(linkLook(words.links[0]!)).toMatchObject({ arrowSize: 1.5, thickness: 0.25 });
    const explicit = await parse(
      source.replace("a --> b", "a --> b [arrowSize: 1.2, thickness: 0.4, traffic-width: 5]"),
    );
    expect(linkLook(explicit.links[0]!)).toMatchObject({ arrowSize: 1.2, thickness: 0.4 });
    expect(explicit.links[0]).toMatchObject({ trafficWidth: 5 });
    for (const bad of ["0", "5.5", "-1", "nope"]) {
      await expect(parse(source.replace("a --> b", `a --> b [traffic-width: ${bad}]`)), bad).rejects.toThrow(
        "traffic-width",
      );
    }
  });
});

describe("opens", () => {
  it("is quoted when written, on Nodes and Links, and is refused in the Header", async () => {
    const source = "server a [text-size: 9]\nserver b\na --> b [text-size: 9]\n";
    let next = source;
    for (const [kind, id] of [
      ["node", "a"],
      ["link", "a>b"],
    ] as const)
      next = editSource(next, await parse(next), { type: "look", kind, id, key: "opens", value: "Shop, code]" });
    expect(next).toContain('server a [text-size: 9, opens: "Shop, code]"]');
    const { nodes, links } = await parse(next);
    expect([nodes[0]!.look?.opens, links[0]!.look?.opens]).toEqual(["Shop, code]", "Shop, code]"]);

    await expect(parse('%%{ opens: "Shop" }%%\nserver a')).rejects.toThrow();
    await expect(parse("server a [opens: ]")).rejects.toThrow();
    const map = await parse(source);
    expect(() =>
      editSource(source, map, { type: "look", kind: "node", id: "a", key: "opens", value: 'a "b"' }),
    ).toThrow("diagram's name");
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
