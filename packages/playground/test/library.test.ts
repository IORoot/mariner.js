import { editSource, parse } from "mariner-js";
import { expect, test } from "vitest";
import { connectionAt, connectionBetween } from "../src/library.ts";

test("a Connection is an arrow on the ground: dropped centred, or drawn between two ground points", async () => {
  expect(editSource("", await parse(""), connectionAt({ x: 5, y: 7 }))).toBe("3,7 --> 7,7 [id: connection1]\n");
  expect(editSource("", await parse(""), connectionBetween({ x: 1.4, y: 7 }, { x: 9.6, y: 2 }))).toBe(
    "1,7 --> 10,2 [id: connection1]\n",
  );
});
