/** The lesson file format, and the check that a file is one. */

/** What a step names: `<area>:<name>` or a single name such as `canvas`. */
export type Target = string;

/** Every step type. To add one: a member here, a row in `SHAPES`, a handler in `steps.ts`. */
export type Step =
  | { type: "clear" }
  | { type: "openTab"; tab: string }
  | { type: "moveCursorTo"; target: Target }
  | { type: "drag"; from: Target; to: Target }
  | { type: "click"; target: Target }
  /** Moves the pointer over `target` without pressing, so the page shows what a hover shows. */
  | { type: "hover"; target: Target }
  /** Types `text` at the end of the editor, a character at a time. */
  | { type: "type"; target: Target; text: string }
  /** Picks `value` in the drop-down `target`, as choosing it from the menu would. */
  | { type: "choose"; target: Target; value: string }
  /** Shows `text`, held for a reading time that follows its length. */
  | { type: "caption"; text: string }
  | { type: "wait"; ms: number }
  /** Highlights `target` and holds until the user clicks it (`click`) or changes the text (`edit`: a drag from it, or typing when it is the editor). Real input that does this does not stop the lesson. */
  | { type: "waitForUser"; target: Target; until: "click" | "edit"; text?: string };

export interface Lesson {
  readonly id: string;
  readonly title: string;
  /** Inline SVG markup for the tile. */
  readonly icon: string;
  readonly steps: readonly Step[];
}

/** The fields each step type needs, and their kind. */
const SHAPES: Record<Step["type"], Record<string, "string" | "number">> = {
  clear: {},
  openTab: { tab: "string" },
  moveCursorTo: { target: "string" },
  drag: { from: "string", to: "string" },
  click: { target: "string" },
  hover: { target: "string" },
  type: { target: "string", text: "string" },
  choose: { target: "string", value: "string" },
  caption: { text: "string" },
  wait: { ms: "number" },
  waitForUser: { target: "string" },
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** The lesson, or an error saying where the file is wrong. */
export const parseLesson = (value: unknown): Lesson => {
  if (!isRecord(value)) throw new Error("A lesson must be an object");
  for (const key of ["id", "title", "icon"]) {
    if (typeof value[key] !== "string" || !value[key]) throw new Error(`A lesson needs a ${key}`);
  }
  if (!Array.isArray(value["steps"]) || !value["steps"].length) throw new Error("A lesson needs steps");
  value["steps"].forEach((step: unknown, index) => {
    const where = `steps[${index}]`;
    if (!isRecord(step)) throw new Error(`${where} must be an object`);
    const shape = SHAPES[step["type"] as Step["type"]];
    if (!Object.hasOwn(SHAPES, String(step["type"])) || !shape) {
      throw new Error(`${where} has an unknown type "${String(step["type"])}"`);
    }
    if (step["type"] === "waitForUser" && step["until"] !== "click" && step["until"] !== "edit") {
      throw new Error(`${where} (waitForUser) needs until: "click" or "edit"`);
    }
    for (const [field, kind] of Object.entries(shape)) {
      if (typeof step[field] !== kind) throw new Error(`${where} (${step["type"]}) needs a ${kind} ${field}`);
    }
  });
  return value as unknown as Lesson;
};
