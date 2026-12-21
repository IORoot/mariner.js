/** Draws a connection from a press on empty ground: two clicks by default, or press, drag and release when the setting is on. A press on an object, a platform or a selected line's handle keeps its usual editing. While a click-to-start line waits for its end, a dot shows its start until the second click or Escape. */
import { type Edit, type Point, roundPoint, type View } from "mariner-js";
import { connectionBetween } from "./library.ts";

/** The connection between two points on the ground, as a plain arrow, or nothing when both round to one spot. */
export const lineBetween = (from: Point, to: Point): Edit | undefined => {
  const [a, b] = [roundPoint(from), roundPoint(to)];
  return a.x === b.x && a.y === b.y ? undefined : connectionBetween(a, b, { operator: "-->" });
};

/** One click on empty ground by default: the first starts a line, the next ends it. A click on the same spot keeps the start. */
export const clickStep = (pending: Point | undefined, at: Point): { pending?: Point; edit?: Edit } => {
  if (!pending) return { pending: at };
  const edit = lineBetween(pending, at);
  return edit ? { edit } : { pending };
};

export interface DrawConnectionOptions {
  /** Where the press is taken: the diagram. */
  readonly diagram: HTMLElement;
  /** Press, drag and release draws, rather than two clicks. */
  dragToDraw(): boolean;
  view(): View | undefined;
  add(edit: Edit): void;
}

export const createDrawConnection = ({ diagram, dragToDraw, view, add }: DrawConnectionOptions) => {
  /** Where the first click of a line was, waiting for its end. */
  let pending: Point | undefined;

  /** Marks the start of a waiting line, at the screen spot of its first click. */
  const dot = document.createElement("div");
  dot.style.cssText =
    "position:fixed;z-index:4;pointer-events:none;display:none;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;background:#29adff;border:2px solid #fff";
  document.body.append(dot);
  const hide = () => {
    dot.style.display = "none";
  };
  const cancel = () => {
    pending = undefined;
    hide();
  };
  window.addEventListener("keydown", (key) => {
    if (key.key === "Escape") cancel();
  });

  diagram.addEventListener(
    "pointerdown",
    (down) => {
      if (down.button !== 0) return;
      const at = view()?.locate(down.clientX, down.clientY);
      // Only empty ground: the canvas under the press, not an object, a platform or a line's handle on top of it. Any of those drops a waiting start.
      if (!(down.target instanceof HTMLCanvasElement) || !at || at.node !== undefined) {
        cancel();
        return;
      }
      // Taken before the renderer sees it, so the press doesn't pan or select.
      down.preventDefault();
      down.stopPropagation();

      if (!dragToDraw()) {
        const wasWaiting = pending !== undefined;
        const step = clickStep(pending, at);
        pending = step.pending;
        if (!pending) hide();
        else if (!wasWaiting) {
          dot.style.left = `${down.clientX}px`;
          dot.style.top = `${down.clientY}px`;
          dot.style.display = "block";
        }
        if (step.edit) add(step.edit);
        return;
      }

      cancel();
      const gesture = new AbortController();
      const { signal } = gesture;
      window.addEventListener(
        "pointerup",
        (up) => {
          if (up.pointerId !== down.pointerId) return;
          gesture.abort();
          const end = view()?.locate(up.clientX, up.clientY);
          const edit = end && lineBetween(at, end);
          if (edit) add(edit);
        },
        { signal },
      );
      window.addEventListener("pointercancel", () => gesture.abort(), { signal });
    },
    { capture: true },
  );
};
