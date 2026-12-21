/** The toolbar's Connection tool: press on empty ground, drag and release, and a connection runs between the two points. */
import type { Edit, View } from "mariner-js";
import { connectionBetween } from "./library.ts";

export interface DrawConnectionOptions {
  readonly button: HTMLButtonElement;
  /** Where the press is taken: the diagram. */
  readonly diagram: HTMLElement;
  view(): View | undefined;
  add(edit: Edit): void;
}

/** Turns the tool on and off with its button; while on, a press on empty ground draws instead of panning. */
export const createDrawConnection = ({ button, diagram, view, add }: DrawConnectionOptions) => {
  let listening: AbortController | undefined;

  const show = (on: boolean) => {
    button.classList.toggle("btn-active", on);
    button.setAttribute("aria-pressed", `${on}`);
    diagram.style.cursor = on ? "crosshair" : "";
  };

  button.addEventListener("click", () => {
    if (listening) {
      listening.abort();
      listening = undefined;
      return show(false);
    }
    listening = new AbortController();
    show(true);
    diagram.addEventListener(
      "pointerdown",
      (down) => {
        if (down.button !== 0) return;
        const start = view()?.locate(down.clientX, down.clientY);
        // Only empty ground: an object or a platform under the press keeps its usual editing.
        if (!start || start.node !== undefined) return;
        // Taken before the renderer sees it, so the press doesn't pan or select.
        down.preventDefault();
        down.stopPropagation();
        const gesture = new AbortController();
        const { signal } = gesture;
        window.addEventListener(
          "pointerup",
          (up) => {
            if (up.pointerId !== down.pointerId) return;
            gesture.abort();
            const end = view()?.locate(up.clientX, up.clientY);
            // A press with no drag draws nothing.
            if (!end || (Math.round(end.x) === Math.round(start.x) && Math.round(end.y) === Math.round(start.y)))
              return;
            add(connectionBetween(start, end));
          },
          { signal },
        );
        window.addEventListener("pointercancel", () => gesture.abort(), { signal });
      },
      { capture: true, signal: listening.signal },
    );
  });
};
