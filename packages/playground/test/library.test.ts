import { editSource, parse } from "mariner-js";
import { expect, test } from "vitest";
import { CONNECTION_LOOKS, connectionAt } from "../src/library.ts";

test("a connection dropped from the Library is 8 units long, centred under the drop, and named; the red arrow writes its colour", async () => {
  const [solid, , , , , red] = CONNECTION_LOOKS;
  expect(editSource("", await parse(""), connectionAt({ x: 10, y: 5 }, solid!))).toBe(
    "6,5 --> 14,5 [id: connection1]\n",
  );
  expect(editSource("", await parse(""), connectionAt({ x: 10, y: 5 }, red!))).toBe(
    "6,5 --> 14,5 [id: connection1, color: red]\n",
  );
});
