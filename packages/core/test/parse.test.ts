import { expect, test } from "vitest";
import { parse } from "../src/index.ts";
import expected from "./examples/small.map.json";
import source from "./examples/small.inframap?raw";

test("parses a small diagram into a laid-out Map", async () => {
  expect(await parse(source)).toEqual(expected);
});
