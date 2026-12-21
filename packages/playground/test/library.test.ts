import { editSource, parse } from "mariner-js";
import { expect, test } from "vitest";
import { CONNECTION_LOOKS, connectionAt, connectionBetween } from "../src/library.ts";

test("each Connections look is dropped as its operator on the ground, the red one in red", async () => {
  const drawn = await Promise.all(
    CONNECTION_LOOKS.map(async (look) => editSource("", await parse(""), connectionAt({ x: 5, y: 7 }, look))),
  );
  expect(drawn).toEqual([
    "3,7 --> 7,7 [id: connection1]\n",
    "3,7 -.-> 7,7 [id: connection1]\n",
    "3,7 ==> 7,7 [id: connection1]\n",
    "3,7 <--> 7,7 [id: connection1]\n",
    "3,7 --- 7,7 [id: connection1]\n",
    "3,7 --> 7,7 [id: connection1, color: red]\n",
  ]);
  expect(
    editSource("", await parse(""), connectionBetween({ x: 1.4, y: 7 }, { x: 9.6, y: 2 }, { operator: "-->" })),
  ).toBe("1,7 --> 10,2 [id: connection1]\n");
});
