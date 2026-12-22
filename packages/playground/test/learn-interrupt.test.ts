import { expect, test } from "vitest";
import { interrupts, type Expected } from "../src/learn/interrupt.ts";
import { isNarrow, NARROW } from "../src/learn/viewport.ts";

// The tests run without a DOM, so the page's elements are stand-ins.
class FakeNode {
  closest() {
    return null;
  }
}
globalThis.Node = FakeNode as never;
globalThis.Element = FakeNode as never;
const node = (inside: boolean) => Object.assign(new FakeNode(), { closest: () => (inside ? {} : null) });

const target = new FakeNode();
const elsewhere = node(false);
const expectedAt = (until: Expected["until"]): Expected => ({
  element: { contains: (other: unknown) => other === target },
  until,
});
const real = (type: string, at: unknown, key?: string) => ({ type, isTrusted: true, key, target: at });

test("real input stops a lesson, except the bar's buttons, focus keys, and the hands-on action", () => {
  expect(interrupts(real("click", elsewhere), undefined)).toBe(true);
  expect(interrupts(real("keydown", elsewhere, "a"), undefined)).toBe(true);
  expect(interrupts({ ...real("click", elsewhere), isTrusted: false }, undefined)).toBe(false);
  expect(interrupts(real("click", node(true)), undefined)).toBe(false);
  expect(interrupts(real("keydown", elsewhere, "Tab"), undefined)).toBe(false);
  expect(interrupts(real("keydown", elsewhere, " "), undefined)).toBe(false);

  // A hands-on step: the expected action satisfies it; anything else still stops.
  expect(interrupts(real("click", target), expectedAt("click"))).toBe(false);
  expect(interrupts(real("keydown", target, "x"), expectedAt("edit"))).toBe(false);
  expect(interrupts(real("click", elsewhere), expectedAt("click"))).toBe(true);
  expect(interrupts(real("keydown", elsewhere, "x"), expectedAt("edit"))).toBe(true);
  // A drag from the target may end in a click somewhere else.
  expect(interrupts(real("click", elsewhere), expectedAt("edit"), true)).toBe(false);
  expect(interrupts(real("click", elsewhere), expectedAt("click"), true)).toBe(true);
});

test("lessons refuse a narrow viewport, by the same query as the CSS", () => {
  expect(isNarrow((query) => ({ matches: query === NARROW }))).toBe(true);
  expect(isNarrow(() => ({ matches: false }))).toBe(false);
  expect(NARROW).toBe("(max-width: 700px)");
});
