import { expect, test } from "vitest";
import { createProgress } from "../src/learn/progress.ts";

const memory = (): Storage => {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  } as Storage;
};

test("finished lessons are remembered across reloads; unfinished ones are not", () => {
  const storage = memory();
  const first = createProgress(storage);
  first.finish("tour");
  expect(first.done("tour")).toBe(true);
  expect(first.done("other")).toBe(false);

  expect(createProgress(storage).done("tour")).toBe(true);
  expect(createProgress(storage).done("other")).toBe(false);
});

test("damaged saved progress reads as nothing done", () => {
  const storage = memory();
  storage.setItem("mariner.lessonsDone", "{oops");
  expect(createProgress(storage).done("tour")).toBe(false);
});
