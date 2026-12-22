import { expect, test } from "vitest";
import { interrupts } from "../src/learn/interrupt.ts";
import { isNarrow, NARROW } from "../src/learn/viewport.ts";

// The tests run without a DOM, so the page's elements are stand-ins.
class FakeElement {
  constructor(private readonly inBar = false) {}
  closest() {
    return this.inBar ? {} : null;
  }
}
globalThis.Element = FakeElement as never;

const elsewhere = new FakeElement();
const real = (type: string, at: unknown, key?: string) => ({ type, isTrusted: true, key, target: at });

test("real input stops a lesson, except the bar's buttons and focus keys", () => {
  expect(interrupts(real("click", elsewhere))).toBe(true);
  expect(interrupts(real("keydown", elsewhere, "a"))).toBe(true);
  expect(interrupts({ ...real("click", elsewhere), isTrusted: false })).toBe(false);
  expect(interrupts(real("click", new FakeElement(true)))).toBe(false);
  expect(interrupts(real("keydown", elsewhere, "Tab"))).toBe(false);
  expect(interrupts(real("keydown", elsewhere, " "))).toBe(false);
});

test("lessons refuse a narrow viewport, by the same query as the CSS", () => {
  expect(isNarrow((query) => ({ matches: query === NARROW }))).toBe(true);
  expect(isNarrow(() => ({ matches: false }))).toBe(false);
  expect(NARROW).toBe("(max-width: 700px)");
});
