/** Every entity type, to drag onto the diagram as a new node. */
import { type Edit, entityTypeNames, getEntityType, type View } from "inframap";

export interface LibraryOptions {
  /** Where the types are listed. */
  readonly list: HTMLElement;
  /** Where they can be dropped. */
  readonly diagram: HTMLElement;
  view(): View | undefined;
  add(edit: Edit): void;
}

export const createLibrary = ({ list, diagram, view, add }: LibraryOptions) => {
  const drop = (entity: string, x: number, y: number) => {
    // Only the drawing takes a drop, not the controls over it.
    const under = document.elementFromPoint(x, y);
    if (under?.tagName !== "CANVAS" || !diagram.contains(under)) return;
    const at = view()?.locate(x, y);
    if (!at) return;
    const { width, depth } = getEntityType(entity)!.size;
    add({
      type: "add",
      entity,
      ...(at.node !== undefined && { parent: at.node }),
      // Centred under the pointer.
      at: { x: Math.round(at.x - width / 2), y: Math.round(at.y - depth / 2) },
    });
  };

  for (const entity of entityTypeNames()) {
    const item = document.createElement("button");
    item.type = "button";
    item.textContent = entity;
    item.addEventListener("pointerdown", (down) => {
      if (down.button !== 0) return;
      down.preventDefault();
      item.setPointerCapture(down.pointerId);
      const ghost = document.createElement("div");
      ghost.className = "ghost";
      ghost.textContent = entity;
      const follow = ({ clientX, clientY }: PointerEvent) =>
        Object.assign(ghost.style, { left: `${clientX + 8}px`, top: `${clientY + 8}px` });
      follow(down);
      document.body.append(ghost);
      const gesture = new AbortController();
      const { signal } = gesture;
      const finish = () => {
        gesture.abort();
        ghost.remove();
      };
      item.addEventListener("pointermove", follow, { signal });
      item.addEventListener("pointerup", (up) => (finish(), drop(entity, up.clientX, up.clientY)), { signal });
      item.addEventListener("pointercancel", finish, { signal });
    });
    list.append(item);
  }
};
