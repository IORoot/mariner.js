/** Which real input ends a playing lesson. */

/** The parts of a DOM event that decide it. */
export interface Input {
  readonly type: string;
  readonly isTrusted: boolean;
  readonly key?: string | undefined;
  readonly target: unknown;
}

/** Keys that only move focus or hold a modifier, such as getting to the control bar. */
const NAVIGATION = new Set(["Tab", "Shift", "Control", "Alt", "Meta"]);

const inside = (selector: string, target: unknown) => target instanceof Element && target.closest(selector) !== null;

/** Whether this input stops the lesson. Clicks the lesson makes are not trusted, and the bar's own buttons are the user's way to steer. */
export const interrupts = (input: Input): boolean => {
  if (!input.isTrusted || inside(".lesson-bar", input.target)) return false;
  if (input.type === "keydown") {
    if (input.key && NAVIGATION.has(input.key)) return false;
    // Space is how a focused button is pressed; on its own, over the page, it only scrolls.
    if (input.key === " " && !inside("input, textarea, [contenteditable]", input.target)) return false;
  }
  return true;
};
