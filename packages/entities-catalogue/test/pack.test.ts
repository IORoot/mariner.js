import { getEntityType, parse, registerEntities } from "@mariner/core";
import { basicEntities } from "@mariner/entities-basic";
import { sharedDrawing } from "@mariner/renderer-three-base/brush";
import { expect, test } from "vitest";
import { checkSkin } from "../../entities-basic/test/skins.ts";
import { catalogue } from "../src/index.ts";

/** By file name: a Pack's is its section's, e.g. `google-cloud.mariner`. */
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

    const source = examples[`../examples/${section.toLowerCase().replaceAll(" ", "-")}.mariner`]!;
    const drawn = new Set((await parse(source)).nodes.map((node) => node.type));
    expect(names.filter((name) => !drawn.has(name))).toEqual([]);
  },
);
