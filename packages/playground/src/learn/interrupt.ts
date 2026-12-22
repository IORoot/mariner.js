/** Which real input ends a playing lesson, and which is the user doing what a hands-on step asked. */

/** The `waitForUser` step that is active: its highlighted element and what it waits for. */
export interface Expected {
  readonly element: Pick<Element, "contains">;
  readonly until: "click" | "edit";
}

/** The parts of a DOM event that decide it. */
export interface Input {
  readonly type: string;
  readonly isTrusted: boolean;
  readonly key?: string | undefined;
  readonly target: unknown;
}

/** Keys that only move focus or hold a modifier, such as getting to the control bar. */
const NAVIGATION = new Set(["Tab", "Shift", "Control", "Alt", "Meta"]);

const within = (parent: Pick<Element, "contains">, target: unknown) =>
  target instanceof Node && parent.contains(target);

const inside = (selector: string, target: unknown) => target instanceof Element && target.closest(selector) !== null;

/**
 * Whether this input stops the lesson. Clicks the lesson makes are not trusted, and the bar's own buttons are the user's way to steer.
 * During a hands-on step the expected action carries on: a click on the target, typing in it (`edit`), or a click that ends a drag begun on it.
 * `pressedOnExpected` is whether the latest pointer press began on the target.
 */
export const interrupts = (input: Input, expected: Expected | undefined, pressedOnExpected = false): boolean => {
  if (!input.isTrusted || inside(".lesson-bar", input.target)) return false;
  if (input.type === "keydown") {
    if (input.key && NAVIGATION.has(input.key)) return false;
    // Space is how a focused button is pressed; on its own, over the page, it only scrolls.
    if (input.key === " " && !inside("input, textarea, [contenteditable]", input.target)) return false;
  }
  if (!expected) return true;
  if (within(expected.element, input.target)) return false;
  return !(input.type === "click" && expected.until === "edit" && pressedOnExpected);
};
