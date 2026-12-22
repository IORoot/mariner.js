/** What each step type does, on the real page. One handler per `Step["type"]`. */
import type { Step } from "./schema.ts";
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

const reveal = (element: HTMLElement) => element.scrollIntoView({ block: "nearest" });

export const handlers: Handlers = {
  async clear({}, { host }) {
    await host.replace("");
  },
  async openTab({ tab }, { find, stage, signal }) {
    const button = find(`tab:${tab}`);
    await stage.moveCursor(button, signal);
    button.click();
    await sleep(300, signal);
  },
  async moveCursorTo({ target }, { find, stage, signal }) {
    const element = find(target);
    reveal(element);
    await stage.moveCursor(element, signal);
  },
  async click({ target }, { find, stage, signal }) {
    const element = find(target);
    reveal(element);
    await stage.moveCursor(element, signal);
    element.click();
    await sleep(300, signal);
  },
  async hover({ target }, { find, stage, signal }) {
    const element = find(target);
    reveal(element);
    const at = await stage.moveCursor(element, signal);
    // What is under that point (the canvas, say) hears it, as it would a real mouse.
    const under = document.elementFromPoint(at.x, at.y);
    // The page works out what is under the pointer as it moves, so it hears two moves.
    under?.dispatchEvent(pointer("pointermove", at, 0));
    await sleep(100, signal);
    under?.dispatchEvent(pointer("pointermove", { x: at.x + 1, y: at.y }, 0));
    await sleep(300, signal);
  },
  async type({ target, text }, { find, stage, signal, host }) {
    const element = find(target);
    reveal(element);
    await stage.moveCursor(element, signal);
    for (const character of text) {
      host.type(character);
      await sleep(character === "\n" ? 350 : 90, signal);
    }
    // Long enough for the diagram to follow the text.
    await sleep(700, signal);
  },
  async drag({ from, to }, { find, stage, signal }) {
    const source = find(from);
    reveal(source);
    const start = await stage.moveCursor(source, signal);
    // The same events a mouse makes, so the real handlers do the work.
    source.dispatchEvent(pointer("pointerdown", start, 1));
    await sleep(200, signal);
    const end = await stage.moveCursor(find(to), signal);
    source.dispatchEvent(pointer("pointermove", end, 1));
    // The page may redraw the source as the pointer moves (a line's dots do); a drag's release is heard on the window anyway.
    (source.isConnected ? source : window).dispatchEvent(pointer("pointerup", end, 0));
    await sleep(500, signal);
  },
  async choose({ target, value }, { find, stage, signal }) {
    const menu = find(target) as HTMLSelectElement;
    reveal(menu);
    await stage.moveCursor(menu, signal);
    menu.value = value;
    menu.dispatchEvent(new Event("change", { bubbles: true }));
    await sleep(500, signal);
  },
  async caption({ text }, { stage }) {
    stage.caption(text);
  },
  async wait({ ms }, { signal }) {
    await sleep(ms, signal);
  },
  async waitForUser({ target, until, text }, { find, stage, signal, host }) {
    const element = find(target);
    reveal(element);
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
