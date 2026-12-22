/** What each step type does, on the real page. One handler per `Step["type"]`. */
import type { Step } from "./schema.ts";
import { readingMs } from "./captions.ts";
import { sleep, Stopped, type Stage } from "./stage.ts";

/** What the player lends a step. */
export interface Context {
  readonly stage: Stage;
  readonly signal: AbortSignal;
  /** The element a `data-lesson` name points at; throws if the page has none. */
  find(target: string): HTMLElement;
  /** The page's own actions. */
  readonly host: Host;
}

/** What the playground lets a lesson do to the user's diagram. */
export interface Host {
  /** The editor's text. */
  text(): string;
  /** Shows this text, drawn before it returns. */
  replace(text: string): Promise<void>;
  /** Types one character at the end of the editor, as the keyboard would. */
  type(character: string): void;
  /** While on, edits add no History versions and don't write the address. Turning it off takes in the text as it is. */
  hold(on: boolean): void;
}

type Handlers = { [T in Step["type"]]: (step: Extract<Step, { type: T }>, context: Context) => Promise<void> };

const pointer = (type: string, { x, y }: { x: number; y: number }, buttons: number): PointerEvent =>
  new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    composed: true,
    pointerId: 1,
    pointerType: "mouse",
    isPrimary: true,
    button: 0,
    buttons,
    clientX: x,
    clientY: y,
  });

/** The element a target names, scrolled into view. */
const locate = ({ find }: Context, target: string) => {
  const element = find(target);
  element.scrollIntoView({ block: "nearest" });
  return element;
};

/** Locates the target and slides the cursor to it. */
const approach = async (context: Context, target: string) => {
  const element = locate(context, target);
  return { element, at: await context.stage.moveCursor(element, context.signal) };
};

export const handlers: Handlers = {
  async clear({}, { host }) {
    await host.replace("");
  },
  async openTab({ tab }, context) {
    const { element } = await approach(context, `tab:${tab}`);
    element.click();
    await sleep(300, context.signal);
  },
  async moveCursorTo({ target }, context) {
    await approach(context, target);
  },
  async click({ target }, context) {
    const { element } = await approach(context, target);
    element.click();
    await sleep(300, context.signal);
  },
  async hover({ target }, context) {
    const { signal } = context;
    const { at } = await approach(context, target);
    // What is under that point (the canvas, say) hears it, as it would a real mouse.
    const under = document.elementFromPoint(at.x, at.y);
    // The page works out what is under the pointer as it moves, so it hears two moves.
    under?.dispatchEvent(pointer("pointermove", at, 0));
    await sleep(100, signal);
    under?.dispatchEvent(pointer("pointermove", { x: at.x + 1, y: at.y }, 0));
    await sleep(300, signal);
  },
  async type({ target, text }, context) {
    const { signal, host } = context;
    await approach(context, target);
    for (const character of text) {
      host.type(character);
      await sleep(character === "\n" ? 350 : 90, signal);
    }
    // Long enough for the diagram to follow the text.
    await sleep(700, signal);
  },
  async drag({ from, to }, context) {
    const { signal } = context;
    const { element: source, at: start } = await approach(context, from);
    // The same events a mouse makes, so the real handlers do the work.
    source.dispatchEvent(pointer("pointerdown", start, 1));
    await sleep(200, signal);
    const { at: end } = await approach(context, to);
    source.dispatchEvent(pointer("pointermove", end, 1));
    // The page may redraw the source as the pointer moves (a line's dots do); a drag's release is heard on the window anyway.
    (source.isConnected ? source : window).dispatchEvent(pointer("pointerup", end, 0));
    await sleep(500, signal);
  },
  async choose({ target, value }, context) {
    const { signal } = context;
    const { element } = await approach(context, target);
    const menu = element as HTMLSelectElement;
    menu.value = value;
    menu.dispatchEvent(new Event("change", { bubbles: true }));
    await sleep(500, signal);
  },
  async caption({ text }, { stage, signal }) {
    stage.caption(text);
    // Held for as long as it takes to read, so the lesson needn't pad with waits.
    await sleep(readingMs(text), signal);
  },
  async wait({ ms }, { signal }) {
    await sleep(ms, signal);
  },
  async waitForUser({ target, until, text }, context) {
    const { stage, signal, host } = context;
    const element = locate(context, target);
    if (text) stage.caption(text);
    element.classList.add("lesson-highlight");
    // Tells tools what the player waits for (scripts/drive.mjs acts on it).
    element.dataset["lessonWait"] = until;
    // The user's own action: a click on the target, or any change to the text (a drag, or typing).
    let finish!: () => void;
    const acted = new Promise<void>((resolve) => (finish = resolve));
    const before = host.text();
    const poll = until === "edit" ? setInterval(() => host.text() !== before && finish(), 200) : undefined;
    if (until === "click") element.addEventListener("click", finish, { once: true, capture: true });
    const stopped = new Promise<never>((_, reject) => {
      if (signal.aborted) return reject(new Stopped());
      signal.addEventListener("abort", () => reject(new Stopped()), { once: true });
    });
    stopped.catch(() => {});
    try {
      await Promise.race([acted, stopped, stage.moveCursor(element, signal).then(() => acted)]);
    } finally {
      clearInterval(poll);
      element.removeEventListener("click", finish, { capture: true });
      element.classList.remove("lesson-highlight");
      delete element.dataset["lessonWait"];
    }
    await sleep(300, signal);
  },
};
