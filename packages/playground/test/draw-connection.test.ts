import { editSource, parse } from "mariner-js";
import { expect, test } from "vitest";
import { clickStep, dragConnection } from "../src/draw-connection.ts";

test("the first click on ground starts a line, the next click ends it, and a click on the same spot draws nothing", async () => {
  const started = clickStep(undefined, { x: 1.4, y: 7 });
  expect(started).toEqual({ pending: { x: 1.4, y: 7 } });

  const ended = clickStep(started.pending, { x: 9.6, y: 2 });
  expect(ended.pending).toBeUndefined();
  expect(editSource("", await parse(""), ended.edit!)).toBe("1,7 --> 10,2 [id: connection1]\n");

  expect(clickStep({ x: 3, y: 3 }, { x: 3.2, y: 2.9 })).toEqual({ pending: { x: 3, y: 3 } });
});

test("a press and release on the same spot draws nothing", () => {
  expect(dragConnection({ x: 5, y: 5 }, { x: 5.2, y: 4.8 })).toBeUndefined();
  expect(dragConnection({ x: 5, y: 5 }, { x: 8, y: 5 })).toBeDefined();
});
