import { editSource, parse } from "mariner-js";
import { expect, test } from "vitest";
import { connectionAt } from "../src/library.ts";

test("dropping a Connection writes an arrow with both ends on the ground, centred on the drop", async () => {
  const edit = connectionAt({ x: 5, y: 7 });
  expect(editSource("", await parse(""), edit)).toBe("3,7 --> 7,7 [id: connection1]\n");
});
