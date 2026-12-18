/**
 * The controls of an editable view, whichever renderer draws it: an entity
 * palette to drag from, linking one node to another, and deleting. They only
 * report `Edit`s; whoever owns the Source applies them.
 */
import {
  type Edit,
  entityTypeNames,
  getEntityType,
  type LinkOperator,
  type Theme,
  type View,
} from "@infrastructuremap/core";

const LINK_TYPES: readonly (readonly [LinkOperator, string])[] = [
  ["-->", "one way"],
  ["<-->", "two way"],
  ["---", "no direction"],
  ["-.->", "dashed"],
  ["==>", "thick"],
];

/** Movement below this is still a click. */
const DRAG_THRESHOLD_PX = 4;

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
  const menu = make("div", "position:fixed;z-index:10;display:none;flex-direction:column;gap:2px;padding:4px");

  let linking = false;
  const showPalette = button("+ Add", () => {
    palette.style.display = palette.style.display === "none" ? "flex" : "none";
    paint();
  });
  const link = button("Link", () => {
    linking = !linking;
    paint();
  });
  link.title = "Drag from one node to another (or hold Alt)";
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
  bar.append(showPalette, link, save, trash);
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
    for (const one of [...palette.children, ...menu.children, save, trash]) colour(one as HTMLElement);
    colour(palette);
    colour(menu);
    colour(showPalette, palette.style.display !== "none");
    colour(link, linking);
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

  const closeMenu = () => (menu.style.display = "none");
  let ends: { from: string; to: string } | undefined;
  for (const [operator, name] of LINK_TYPES) {
    const item = button(`${operator}  ${name}`, () => {
      closeMenu();
      if (ends) emit({ type: "link", ...ends, operator });
    });
    item.style.textAlign = "left";
    item.style.whiteSpace = "pre";
    menu.append(item);
  }

  /** A link being dragged is drawn as a line in client px. */
  const drawLine = (from: PointerEvent) => {
    const namespace = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(namespace, "svg");
    svg.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:9;pointer-events:none";
    const line = document.createElementNS(namespace, "line");
    const set = (end: string, { clientX, clientY }: PointerEvent) => {
      line.setAttribute(`x${end}`, `${clientX}`);
      line.setAttribute(`y${end}`, `${clientY}`);
    };
    set("1", from);
    set("2", from);
    line.setAttribute("stroke", theme().text);
    line.setAttribute("stroke-width", "2");
    line.setAttribute("stroke-dasharray", "6 4");
    svg.append(line);
    element.append(svg);
    return { to: (event: PointerEvent) => set("2", event), remove: () => svg.remove() };
  };

  let swallowClick = false;
  // Ahead of the renderer's own listeners, so that a link drag neither moves a node nor pans.
  element.addEventListener(
    "pointerdown",
    (down) => {
      swallowClick = false;
      if (!menu.contains(down.target as Node)) closeMenu();
      if ((down.target as Element).tagName !== "CANVAS" || down.button !== 0 || !(linking || down.altKey)) return;
      const from = view.locate(down.clientX, down.clientY)?.node;
      if (from === undefined) return;
      down.stopPropagation();
      element.focus({ preventScroll: true });
      const line = drawLine(down);
      track(down, line.to, (up) => {
        line.remove();
        if (!up) return;
        swallowClick = Math.hypot(up.clientX - down.clientX, up.clientY - down.clientY) >= DRAG_THRESHOLD_PX;
        const to = onDiagram(up.clientX, up.clientY) ? view.locate(up.clientX, up.clientY)?.node : undefined;
        if (to === undefined || to === from) return;
        ends = { from, to };
        Object.assign(menu.style, { display: "flex", left: `${up.clientX}px`, top: `${up.clientY}px` });
        // Kept inside the window.
        const { width, height } = menu.getBoundingClientRect();
        menu.style.left = `${Math.max(0, Math.min(up.clientX, window.innerWidth - width))}px`;
        menu.style.top = `${Math.max(0, Math.min(up.clientY, window.innerHeight - height))}px`;
      });
    },
    { capture: true, signal },
  );
  element.addEventListener(
    "click",
    (event) => {
      if (swallowClick) event.stopPropagation();
      swallowClick = false;
    },
    { capture: true, signal },
  );
  element.addEventListener(
    "keydown",
    (event) => {
      // Keys typed into a field, as in the properties panel, are the field's.
      if ((event.target as Element).closest("input, select, textarea")) return;
      if (event.key === "Escape") {
        closeMenu();
        linking = false;
        paint();
      } else if ((event.key === "Delete" || event.key === "Backspace") && selected()) {
        event.preventDefault();
        remove();
      }
    },
    { signal },
  );
  const stopSelecting = view.on("click", paint);

  // Focusable, so that a click on the diagram gives it the Delete key.
  element.tabIndex = 0;
  element.append(panel, menu);
  paint();

  return {
    /** Call after the view gets a new Map or theme. */
    update() {
      // The ends of a half-made link may be gone.
      closeMenu();
      paint();
    },
    dispose() {
      listening.abort();
      stopSelecting();
      panel.remove();
      menu.remove();
      element.removeAttribute("tabindex");
    },
  };
};
