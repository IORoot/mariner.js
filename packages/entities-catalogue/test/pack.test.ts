import { editSource, getEntityType, parse, registerEntities } from "@mariner/core";
import { basicEntities } from "@mariner/entities-basic";
import { sharedDrawing } from "@mariner/renderer-three-base/brush";
import { expect, test } from "vitest";
import { checkSkin } from "../../entities-basic/test/skins.ts";
import { catalogue } from "../src/index.ts";

/** By file name: a Pack's is its section's, e.g. `google-cloud.mariner`, or `c-sharp.mariner` for C#. */
const examples = import.meta.glob<string>("../examples/*.mariner", { query: "?raw", import: "default", eager: true });

// A new type needs no change here: it is held to this by being in a Pack.
test.each(Object.entries(catalogue))(
  "every type in %s has a name, colours, a skin, and a place in the example",
  async (section, pack) => {
    // The examples stand their objects on the starter Pack's platforms.
    registerEntities(basicEntities);
    registerEntities(pack);
    const names = Object.keys(pack.types!);

    for (const name of names) {
      const type = getEntityType(name)!;
      expect(type.name, name).toMatch(/\S/);
      expect(Object.keys(type.colours!), name).toEqual(type.colourRoles);
      for (const colour of Object.values(type.colours!)) expect(colour, name).toMatch(/^#[\da-f]{6}$/);
      checkSkin(name);
      if (!type.platform) {
        const { width, height, depth } = type.size;
        expect(sharedDrawing(name)?.size, name).toEqual([width, height, depth]);
      }
    }

    const source =
      examples[
        `../examples/${section.toLowerCase().replaceAll(" ", "-").replace("#", "-sharp").replace("++", "-plus-plus")}.mariner`
      ]!;
    const drawn = new Set((await parse(source)).nodes.map((node) => node.type));
    expect(names.filter((name) => !drawn.has(name))).toEqual([]);
  },
);

/** Each provider's levels, outermost first, and something to stand on the last. */
test.each([
  ["azure-subscription", "azure-resource-group", "azure-vnet", "azure-subnet", "azure-firewall"],
  ["azure-subscription", "azure-resource-group", "azure-vnet", "azure-subnet", "azure-nsg", "azure-nsg-rule"],
  ["aws-account", "aws-region", "aws-vpc", "aws-subnet", "aws-lambda"],
  ["gcp-project", "gcp-vpc", "gcp-subnet", "gcp-cloud-run"],
])("%s holds each level dropped on the one before, and an object on the last", async (...types) => {
  registerEntities(basicEntities);
  for (const pack of Object.values(catalogue)) registerEntities(pack);

  // Each platform arrives small, and is drawn out to make room for the next.
  let source = "";
  for (const [i, entity] of types.entries()) {
    const at = { x: i * 4, y: i * 4 };
    source = editSource(source, await parse(source), { type: "add", entity, at });
    if (!getEntityType(entity)?.platform) continue;
    for (const side of ["right", "bottom"] as const)
      source = editSource(source, await parse(source), { type: "resize", id: `${entity}1`, side, by: 40 - i * 8 });
  }
  const { nodes } = await parse(source);
  expect(nodes.map(({ type, parent }) => [type, parent])).toEqual(
    types.map((type, i) => [type, i ? `${types[i - 1]}1` : undefined]),
  );
});
