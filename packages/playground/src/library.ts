/** Every entity type, pictured, to drag onto the diagram as a new node. */
import {
  type Edit,
  entityTypeNames,
  getEntityType,
  parse,
  primitiveNames,
  type RenderOptions,
  type View,
} from "mariner-js";
import type { Studio } from "./studio.ts";

export interface LibraryOptions {
  /** Where the types are listed. */
  readonly list: HTMLElement;
  /** Where they can be dropped. */
  readonly diagram: HTMLElement;
  view(): View | undefined;
  add(edit: Edit): void;
  /** Takes the pictures. */
  readonly studio: Studio;
  /** What the diagram is drawn with, which the pictures follow. */
  look(): RenderOptions;
}

/** The Library item that is a line, not an entity. */
const CONNECTION = "Connection";

/** An arrow with both ends on the ground, between two points. */
export const connectionBetween = (from: { x: number; y: number }, to: { x: number; y: number }): Edit => ({
  type: "link",
  operator: "-->",
  from: { x: Math.round(from.x), y: Math.round(from.y) },
  to: { x: Math.round(to.x), y: Math.round(to.y) },
});

/** A short arrow on the ground, centred under the drop. */
export const connectionAt = ({ x, y }: { x: number; y: number }): Edit =>
  connectionBetween({ x: x - 2, y }, { x: x + 2, y });

export const createLibrary = ({ list, diagram, view, add, look, studio }: LibraryOptions) => {
  const drop = (entity: string, x: number, y: number) => {
    // Only the drawing takes a drop, not the controls over it.
    const under = document.elementFromPoint(x, y);
    if (under?.tagName !== "CANVAS" || !diagram.contains(under)) return;
    const at = view()?.locate(x, y);
    if (!at) return;
    if (entity === CONNECTION) return add(connectionAt(at));
    const { width, depth } = getEntityType(entity)!.size;
    add({
      type: "add",
      entity,
      ...(at.node !== undefined && { parent: at.node }),
      // Centred under the pointer.
      at: { x: Math.round(at.x - width / 2), y: Math.round(at.y - depth / 2) },
    });
  };

  /** The plain shapes, apart and below, since they stand for nothing in particular. */
  const shapes = document.createElement("section");
  shapes.className = "shapes card card-border bg-base-200 col-span-full mt-2 gap-2 p-2";
  const heading = document.createElement("h2");
  heading.className = "text-xs font-semibold uppercase opacity-60";
  heading.textContent = "Shapes";
  const grid = document.createElement("div");
  grid.className = "tiles";
  shapes.append(heading, grid);

  const pictures = new Map<string, HTMLImageElement>();
  for (const entity of [...entityTypeNames(), CONNECTION]) {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "tile";
    item.append(entity);
    if (entity !== CONNECTION) {
      const picture = document.createElement("img");
      picture.alt = "";
      picture.draggable = false;
      pictures.set(entity, picture);
      item.prepend(picture);
    }
    item.addEventListener("pointerdown", (down) => {
      if (down.button !== 0) return;
      down.preventDefault();
      item.setPointerCapture(down.pointerId);
      const ghost = document.createElement("div");
      ghost.className = "ghost badge badge-outline bg-base-100 font-mono shadow-md";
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
    (primitiveNames.includes(entity) || entity === CONNECTION ? grid : list).append(item);
  }
  list.append(shapes);

  /** The look the pictures were last taken with. */
  let taken: string | undefined;
  let queue = Promise.resolve();

  const photograph = async (options: RenderOptions) => {
    for (const [entity, picture] of pictures) {
      const [node] = (await parse(`${entity} picture`)).nodes;
      const shot = await studio.take(node!, options);
      if (!shot) continue;
      const old = picture.src;
      picture.src = URL.createObjectURL(shot);
      if (old) URL.revokeObjectURL(old);
    }
  };

  return {
    /** Takes the pictures again if the diagram's look has changed. Call when the list is on show. */
    refresh() {
      const options = look();
      const wanted = JSON.stringify(options);
      if (wanted === taken) return;
      taken = wanted;
      queue = queue
        .then(() => photograph(options))
        .catch((error: unknown) => {
          taken = undefined;
          console.warn("Couldn't picture the library", error);
        });
    },
  };
};
