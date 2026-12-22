/** What a lesson puts on screen: a fake cursor, a caption at the top, and the control bar. */

export class Stopped extends Error {
  constructor() {
    super("Lesson stopped");
  }
}

/** Waits, or rejects with `Stopped` as soon as the signal aborts. */
export const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(new Stopped());
    const timer = setTimeout(() => (signal.removeEventListener("abort", stop), resolve()), ms);
    const stop = () => (clearTimeout(timer), reject(new Stopped()));
    signal.addEventListener("abort", stop, { once: true });
  });

export const CURSOR_MS = 700;

const element = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, parent: HTMLElement) => {
  const made = document.createElement(tag);
  made.className = className;
  parent.append(made);
  return made;
};

export interface Stage {
  /** Slides the cursor to the middle of an element, or a point. */
  moveCursor(to: Element | { x: number; y: number }, signal: AbortSignal): Promise<{ x: number; y: number }>;
  caption(text: string): void;
  /** Shows the control bar: the buttons are replaced by the given ones. */
  controls(buttons: readonly { label: string; run(): void }[]): void;
  /** Takes everything down. */
  clear(): void;
}

export const centre = (target: Element) => {
  const { left, top, width, height } = target.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
};

export const createStage = (parent: HTMLElement = document.body): Stage => {
  const root = element("div", "lesson-stage", parent);
  const cursor = element("div", "lesson-cursor", root);
  cursor.hidden = true;
  cursor.innerHTML =
    '<svg viewBox="0 0 24 24" width="28" height="28"><path d="M4 2l16 9-7 2-3 7z" fill="white" stroke="black" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  const bar = element("div", "lesson-bar", root);
  const caption = element("div", "lesson-caption", bar);
  const buttons = element("div", "lesson-buttons", bar);
  bar.hidden = true;
  let at: { x: number; y: number } | undefined;

  return {
    async moveCursor(to, signal) {
      const point = to instanceof Element ? centre(to) : to;
      if (!at) {
        // First appearance: no glide from the corner.
        cursor.style.transition = "none";
        Object.assign(cursor.style, { left: `${point.x}px`, top: `${point.y}px` });
        cursor.hidden = false;
        void cursor.offsetWidth;
      }
      cursor.style.transition = "";
      Object.assign(cursor.style, { left: `${point.x}px`, top: `${point.y}px` });
      at = point;
      await sleep(CURSOR_MS, signal);
      return point;
    },
    caption(text) {
      bar.hidden = false;
      caption.textContent = text;
      caption.hidden = !text;
    },
    controls(list) {
      bar.hidden = false;
      buttons.replaceChildren(
        ...list.map(({ label, run }) => {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "btn btn-sm";
          button.textContent = label;
          button.addEventListener("click", run);
          return button;
        }),
      );
    },
    clear() {
      root.remove();
    },
  };
};
