import { expect, test } from "vitest";
import { parse, ParseError } from "../src/index.ts";
import expected from "./examples/small.map.json";
import source from "./examples/small.inframap?raw";

test("parses a small diagram into a laid-out Map", async () => {
  expect(await parse(source)).toEqual(expected);
});

test("rejects a mistake with a ParseError pointing at it", async () => {
  const error = await parse('server web1 "Web"\n  server web1\n').catch((thrown: unknown) => thrown);

  expect(error).toBeInstanceOf(ParseError);
  expect(error).toMatchObject({ _tag: "ParseError", line: 2, column: 10, message: '2:10: Duplicate id "web1"' });
});
