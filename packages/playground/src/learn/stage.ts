/** What a lesson puts on screen: a fake cursor, a caption at the top, and the control bar. */
import { paceOf, sleepWithPace, Stopped } from "./pace.ts";

export { Stopped };

/** Waits, or rejects with `Stopped` as soon as the signal aborts. While the lesson is paused, the clock stops. */
export const sleep = (ms: number, signal: AbortSignal): Promise<void> => {
  const pace = paceOf(signal);
  if (pace) return sleepWithPace(ms, signal, pace);
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(new Stopped());
    const timer = setTimeout(() => (signal.removeEventListener("abort", stop), resolve()), ms);
    const stop = () => (clearTimeout(timer), reject(new Stopped()));
    signal.addEventListener("abort", stop, { once: true });
  });
};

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
  /** Shows or hides captions; the latest caption comes back when they are switched on. */
  showCaptions(on: boolean): void;
  /** Shows the control bar: the buttons are replaced by the given ones. */
  controls(buttons: readonly { label: string; icon?: string; run(): void; pressed?: boolean }[]): void;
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
  let text = "";
  let captions = true;
  const paint = () => {
    caption.textContent = text;
    caption.hidden = !text || !captions;
  };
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
    caption(next) {
      bar.hidden = false;
      text = next;
      paint();
    },
    showCaptions(on) {
      captions = on;
      paint();
    },
    controls(list) {
      bar.hidden = false;
      buttons.replaceChildren(
        ...list.map(({ label, icon, run, pressed }) => {
          const button = document.createElement("button");
          button.type = "button";
          button.className = icon ? "btn btn-sm btn-square btn-ghost" : "btn btn-sm";
          if (icon) {
            button.title = label;
            button.setAttribute("aria-label", label);
            button.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon}</svg>`;
          } else button.textContent = label;
          if (pressed !== undefined) button.setAttribute("aria-pressed", String(pressed));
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
