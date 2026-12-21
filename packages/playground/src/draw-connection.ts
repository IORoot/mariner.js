/** Draws a connection from a press on empty ground: two clicks by default, or press, drag and release when the setting is on. A press on an object or a platform keeps its usual editing. */
import type { Edit, View } from "mariner-js";
import { connectionBetween } from "./library.ts";

export interface Point {
  x: number;
  y: number;
}

const sameSpot = (a: Point, b: Point) => Math.round(a.x) === Math.round(b.x) && Math.round(a.y) === Math.round(b.y);

/** The connection between two points on the ground, or nothing when both round to one spot. */
export const dragConnection = (from: Point, to: Point): Edit | undefined =>
  sameSpot(from, to) ? undefined : connectionBetween(from, to);

/** One click on empty ground by default: the first starts a line, the next ends it. A click on the same spot keeps the start. */
export const clickStep = (pending: Point | undefined, at: Point): { pending?: Point; edit?: Edit } => {
  if (!pending) return { pending: at };
  if (sameSpot(pending, at)) return { pending };
  return { edit: connectionBetween(pending, at) };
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

  diagram.addEventListener(
    "pointerdown",
    (down) => {
      if (down.button !== 0) return;
      const at = view()?.locate(down.clientX, down.clientY);
      // Only empty ground: an object or a platform under the press keeps its usual editing, and drops a waiting start.
      if (!at || at.node !== undefined) {
        pending = undefined;
        return;
      }
      // Taken before the renderer sees it, so the press doesn't pan or select.
      down.preventDefault();
      down.stopPropagation();

      if (!dragToDraw()) {
        const step = clickStep(pending, at);
        pending = step.pending;
        if (step.edit) add(step.edit);
        return;
      }

      pending = undefined;
      const gesture = new AbortController();
      const { signal } = gesture;
      window.addEventListener(
        "pointerup",
        (up) => {
          if (up.pointerId !== down.pointerId) return;
          gesture.abort();
          const end = view()?.locate(up.clientX, up.clientY);
          const edit = end && dragConnection(at, end);
          if (edit) add(edit);
        },
        { signal },
      );
      window.addEventListener("pointercancel", () => gesture.abort(), { signal });
    },
    { capture: true },
  );
};
