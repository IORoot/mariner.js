import { expect, test } from "vitest";
import { createLiveStore, parse, registerEntities } from "../src/index.ts";

const entity = { size: { width: 4, depth: 4, height: 4 }, colourRoles: ["body"] };
registerEntities({ types: { hub: entity, leaf: entity } });

test("live data on a segment changes only that segment, and never its parent or legs", async () => {
  // Segments 1, 1.1 (a leg of 1) and 2 (a second root); live data for 1.1 must not reach 1 or 2.
  const map = await parse("hub r [at: 0,0]\nleaf a [at: 20,0]\nleaf b [at: 20,10]\nr --> a\n1@3 --> b\nr --> b");
  const store = createLiveStore({ now: () => 1000 });
  store.apply({ "1.1": { "bw-up": { value: 50, unit: "%" } } });
  const drawn = store.applyTo(map).links;
  expect(drawn.map(({ id, bandwidth }) => [id, bandwidth?.up])).toEqual([
    ["1", undefined],
    ["1.1", 50],
    ["2", undefined],
  ]);
});
