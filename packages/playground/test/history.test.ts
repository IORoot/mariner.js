import { expect, test } from "vitest";
import { createHistory } from "../src/history.ts";

test("history follows undo and redo, and a new change drops what was undone", () => {
  const history = createHistory("server a\n");
  history.record("server a\nserver b\n");
  history.record("server a [color: red]\nserver b\n");
  expect(history.versions().map((version) => version.label)).toEqual([
    "Opened",
    "line 2: + server b",
    "line 1 a: + color: red",
  ]);

  // The editor's own undo arrives as text already seen.
  history.record("server a\nserver b\n");
  expect(history.at()).toBe(1);
  expect(history.go(0)).toBe("server a\n");
  history.record("server a\n");
  expect(history.versions()).toHaveLength(3);

  history.record("server c\n");
  expect(history.versions().map((version) => version.text)).toEqual(["server a\n", "server c\n"]);
});
