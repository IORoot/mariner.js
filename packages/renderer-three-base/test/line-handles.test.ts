import { parse, registerEntities } from "@mariner/core";
import { expect, test } from "vitest";
import { handledLine } from "../src/line-handles.ts";

const entity = { size: { width: 4, depth: 4, height: 4 }, colourRoles: ["body"] };
registerEntities({ types: { server: entity } });

test("offers a line's corners and ends whether they are on a node, on another line or loose", async () => {
  const map = await parse(`server a [at: 0,0]
server b [at: 12,0]
server c [at: 12,8]
a --> b [id: 1]
1@3 --> c [id: 1.1]
c --> 1@3 [id: 2]
`);
  // A root line attaches to its nodes' sides.
  expect(handledLine(map, { kind: "link", id: "1" })).toMatchObject({ fromNode: { id: "a" }, toNode: { id: "b" } });
  // A branch starts on a unit of line 1, not a node, and still has corners and an end to drag.
  const leg = handledLine(map, { kind: "link", id: "1.1" });
  expect(leg?.corners.length).toBeGreaterThanOrEqual(2);
  expect(leg).toMatchObject({ fromNode: undefined, toNode: { id: "c" } });
  // A merge ends on a unit of line 1.
  const merge = handledLine(map, { kind: "link", id: "2" });
  expect(merge?.corners.length).toBeGreaterThanOrEqual(2);
  expect(merge).toMatchObject({ fromNode: { id: "c" }, toNode: undefined });
  expect(handledLine(map, null)).toBeUndefined();
});
