import { expect, test } from "vitest";
import { lessons } from "../src/lessons.ts";
import { parseLesson } from "../src/learn/schema.ts";

test("every lesson file is valid, with a unique id", () => {
  expect(lessons.length).toBeGreaterThan(0);
  expect(new Set(lessons.map(({ id }) => id)).size).toBe(lessons.length);
});

test("a lesson with an unknown step, or a step missing its target, is rejected", () => {
  const lesson = (step: unknown) => ({ id: "x", title: "X", icon: "<svg/>", steps: [step] });
  expect(() => parseLesson(lesson({ type: "dance" }))).toThrow(/steps\[0\].*dance/);
  expect(() => parseLesson(lesson({ type: "click" }))).toThrow(/steps\[0\].*target/);
  expect(parseLesson(lesson({ type: "drag", from: "a:b", to: "canvas" })).steps).toHaveLength(1);
  expect(() => parseLesson(lesson({ type: "hover" }))).toThrow(/steps\[0\].*target/);
  expect(parseLesson(lesson({ type: "hover", target: "canvas:left" })).steps).toHaveLength(1);
});

test("a waitForUser step must say what the user does", () => {
  const lesson = (step: unknown) => ({ id: "x", title: "X", icon: "<svg/>", steps: [step] });
  expect(() => parseLesson(lesson({ type: "waitForUser", target: "a:b" }))).toThrow(/until/);
  expect(parseLesson(lesson({ type: "waitForUser", target: "a:b", until: "click" })).steps).toHaveLength(1);
});

test("every lesson ends with a hands-on step, and the lessons are among them", () => {
  for (const { steps } of lessons) expect(steps.some(({ type }) => type === "waitForUser")).toBe(true);
  expect(lessons.map(({ id }) => id)).toEqual(expect.arrayContaining(["save-and-share", "connect-objects"]));
});

test("Edit via text types into the editor and ends hands-on", () => {
  const steps = lessons.find(({ id }) => id === "edit-via-text")?.steps ?? [];
  expect(steps.some(({ type }) => type === "type")).toBe(true);
  expect(steps.at(-2)?.type).toBe("waitForUser");
  expect(() =>
    parseLesson({ id: "x", title: "X", icon: "<svg/>", steps: [{ type: "type", target: "editor" }] }),
  ).toThrow(/text/);
});

test("Style a connection picks a line and a traffic type in the panel, and ends hands-on", () => {
  const steps = lessons.find(({ id }) => id === "style-a-connection")?.steps ?? [];
  const chosen = steps.filter((step) => step.type === "choose").map((step) => step.target);
  expect(chosen).toEqual(["properties:line", "properties:traffic"]);
  expect(steps.at(-2)?.type).toBe("waitForUser");
  const lesson = (step: unknown) => ({ id: "x", title: "X", icon: "<svg/>", steps: [step] });
  expect(() => parseLesson(lesson({ type: "choose", target: "a:b" }))).toThrow(/value/);
});
