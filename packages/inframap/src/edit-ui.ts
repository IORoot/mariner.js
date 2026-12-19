/**
 * The controls of an editable view, whichever renderer draws it: an entity
 * palette to drag from, saving the view, and deleting. They only
 * report `Edit`s; whoever owns the Source applies them.
 */
import {
  type Edit,
  entityTypeNames,
  getEntityType,
  type Theme,
  type View,
} from "@infrastructuremap/core";

export interface EditUiOptions {
  readonly view: View;
  emit(edit: Edit): void;
  /** The theme on screen. */
  theme(): Theme;
}

export const createEditUi = (element: HTMLElement, { view, emit, theme }: EditUiOptions) => {
  const document = element.ownerDocument;
  const window = document.defaultView!;
  const listening = new AbortController();
  const { signal } = listening;

  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, css: string, text = "") => {
    const made = document.createElement(tag);
    made.style.cssText = css;
    made.textContent = text;
    return made;
  };
  const button = (text: string, onClick?: () => void) => {
    const made = make("button", "font:12px monospace;padding:3px 8px;cursor:pointer", text);
    made.type = "button";
    if (onClick) made.addEventListener("click", onClick);
    return made;
  };

  const panel = make(
    "div",
    "position:absolute;left:8px;right:8px;bottom:8px;display:flex;flex-direction:column;align-items:flex-start;gap:4px;pointer-events:none",
  );
  const palette = make("div", "display:none;flex-wrap:wrap;gap:4px;padding:6px;max-height:160px;overflow:auto;pointer-events:auto");
  const bar = make("div", "display:flex;gap:4px;pointer-events:auto");
  const showPalette = button("+ Add", () => {
    palette.style.display = palette.style.display === "none" ? "flex" : "none";
    paint();
  });
  const selected = () => view.getViewState().selection;
  const remove = () => {
    const selection = selected();
    if (selection) emit({ type: "delete", ...selection });
  };
  const trash = button("Delete", remove);
  // Camera moves and collapsing are temporary until this writes them into the Source.
  const save = button("Save view", () => {
    const { camera, collapsed } = view.getViewState();
    emit({ type: "save-view", camera, collapsed });
  });
  bar.append(showPalette, save, trash);
  panel.dataset["inframap"] = "actions";
  palette.dataset["inframap"] = "palette";
  panel.append(palette, bar);

  /** Colours follow the theme; a toggle that is on is inverted. */
  const paint = () => {
    const { text, textBackground } = theme();
    const colour = (made: HTMLElement, on = false) =>
      Object.assign(made.style, {
        color: on ? textBackground : text,
        background: on ? text : textBackground,
        border: `1px solid ${text}`,
      });
    for (const one of [...palette.children, save, trash]) colour(one as HTMLElement);
    colour(palette);
    colour(showPalette, palette.style.display !== "none");
    trash.style.display = selected() ? "" : "none";
  };

  /** Only the diagram itself takes a drop, not the controls over it. */
  const onDiagram = (x: number, y: number) => {
    const under = document.elementFromPoint(x, y);
    return under?.tagName === "CANVAS" && element.contains(under);
  };

  /** Follows the pointer that made `down` until it lifts; `end` gets nothing if the press is cancelled. */
  const track = (down: PointerEvent, move: (event: PointerEvent) => void, end: (event?: PointerEvent) => void) => {
    const gesture = new AbortController();
    const options = { signal: AbortSignal.any([signal, gesture.signal]) };
    const own = (run: (event: PointerEvent) => void) => (event: PointerEvent) => {
      if (event.pointerId === down.pointerId) run(event);
    };
    window.addEventListener("pointermove", own(move), options);
    window.addEventListener("pointerup", own((event) => (gesture.abort(), end(event))), options);
    window.addEventListener("pointercancel", own(() => (gesture.abort(), end())), options);
  };

  const drop = (entity: string, x: number, y: number) => {
    const at = onDiagram(x, y) ? view.locate(x, y) : undefined;
    if (!at) return;
    const { width, depth } = getEntityType(entity)!.size;
    emit({
      type: "add",
      entity,
      ...(at.node !== undefined && { parent: at.node }),
      // Centred under the pointer.
      at: { x: Math.round(at.x - width / 2), y: Math.round(at.y - depth / 2) },
    });
  };

  for (const entity of entityTypeNames()) {
    const item = button(entity);
    item.style.touchAction = "none";
    item.style.cursor = "grab";
    item.addEventListener("pointerdown", (down) => {
      if (down.button !== 0) return;
      down.preventDefault();
      const ghost = make("div", "position:fixed;z-index:10;pointer-events:none;font:12px monospace;padding:3px 8px;opacity:0.85", entity);
      const follow = ({ clientX, clientY }: PointerEvent) =>
        Object.assign(ghost.style, { left: `${clientX + 8}px`, top: `${clientY + 8}px` });
      const { text, textBackground } = theme();
      Object.assign(ghost.style, { color: text, background: textBackground, border: `1px dashed ${text}` });
      follow(down);
      element.append(ghost);
      track(down, follow, (up) => {
        ghost.remove();
        if (up) drop(entity, up.clientX, up.clientY);
      });
    });
    palette.append(item);
  }

  element.addEventListener(
    "keydown",
    (event) => {
      // Keys typed into a field, as in the properties panel, are the field's.
      if ((event.target as Element).closest("input, select, textarea")) return;
      if ((event.key === "Delete" || event.key === "Backspace") && selected()) {
        event.preventDefault();
        remove();
      }
    },
    { signal },
  );
  const stopSelecting = view.on("click", paint);

  // Focusable, so that a click on the diagram gives it the Delete key.
  element.tabIndex = 0;
  element.append(panel);
  paint();

  return {
    /** Call after the view gets a new Map or theme. */
    update() {
      paint();
    },
    dispose() {
      listening.abort();
      stopSelecting();
      panel.remove();
      element.removeAttribute("tabindex");
    },
  };
};
