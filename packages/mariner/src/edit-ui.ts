/**
 * The keyboard controls of an editable view, whichever renderer draws it: Cmd or
 * Ctrl with A selects every node, Cmd or Ctrl with C and V copy the selected node or
 * connection and paste a copy beside it, Delete removes what is selected, and the arrows
 * move the selected nodes, not links, a unit, or four with Shift. It only reports the `Edit`; whoever owns the Source
 * applies it, and offers adding and saving the view in its own interface.
 */
import type { Edit, View } from "@mariner/core";

/** The ground direction of each arrow, as `[right, up]` on screen. */
const ARROWS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowRight: [1, 0],
  ArrowLeft: [-1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
};

/**
 * An arrow as a step over the ground, along whichever axis the camera's quarter
 * puts nearest to it: from the start, Right is +x and Up is -y.
 */
const stepFor = ([right, up]: readonly [number, number], yaw: number, by: number) => {
  const quarter = (Math.floor((yaw + 45 + 44) / 90) * Math.PI) / 2;
  const [cos, sin] = [Math.round(Math.cos(quarter)), Math.round(Math.sin(quarter))];
  return { dx: (right * cos - up * sin) * by, dy: (-right * sin - up * cos) * by };
};

export interface EditUiOptions {
  readonly view: View;
  emit(edit: Edit): void;
  selectAll(): void;
}

export const createEditUi = (element: HTMLElement, { view, emit, selectAll }: EditUiOptions) => {
  const listening = new AbortController();
  /** The node or connection Cmd-C copied, which Cmd-V pastes a copy of. */
  let copied: string | undefined;

  element.addEventListener(
    "keydown",
    (event) => {
      // Keys typed into a field, as in the properties panel, are the field's.
      if ((event.target as Element).closest("input, select, textarea")) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "a") {
        event.preventDefault();
        selectAll();
        return;
      }
      const selected = view.selected();
      const nodes = selected.flatMap((ref) => (ref.kind === "node" ? [ref.id] : []));
      const [id, ...also] = nodes;
      const [first] = selected;
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "c" && first !== undefined) {
        event.preventDefault();
        copied = first.id;
        return;
      }
      if (
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        event.key.toLowerCase() === "v" &&
        copied !== undefined
      ) {
        event.preventDefault();
        emit({ type: "duplicate", id: copied });
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const arrow = ARROWS[event.key];
      if (event.key === "Delete" || event.key === "Backspace") {
        const [first, ...rest] = selected;
        if (!first) return;
        event.preventDefault();
        emit({ type: "delete", ...first, ...(rest.length && { also: rest.map((ref) => ref.id) }) });
      } else if (arrow && id !== undefined && !view.getViewState().flipped) {
        event.preventDefault();
        emit({
          type: "move",
          id,
          ...(also.length && { also }),
          ...stepFor(arrow, view.getViewState().camera.yaw, event.shiftKey ? 4 : 1),
        });
      }
    },
    { signal: listening.signal },
  );
  // Focusable, so that a click on the diagram gives it the Delete key.
  element.tabIndex = 0;

  return {
    dispose() {
      listening.abort();
      element.removeAttribute("tabindex");
    },
  };
};
