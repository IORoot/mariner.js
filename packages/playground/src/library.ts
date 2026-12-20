/** Every entity type, pictured, to drag onto the diagram as a new node. */
import {
  type Edit,
  entityTypeNames,
  getEntityType,
  parse,
  primitiveNames,
  render,
  type RenderOptions,
  type View,
} from "mariner";

export interface LibraryOptions {
  /** Where the types are listed. */
  readonly list: HTMLElement;
  /** Where they can be dropped. */
  readonly diagram: HTMLElement;
  view(): View | undefined;
  add(edit: Edit): void;
  /** What the diagram is drawn with, which the pictures follow. */
  look(): RenderOptions;
}

/** A picture's size in CSS px, and what of it the model may fill. */
const PICTURE = { width: 128, height: 104, fit: 0.86 };
/** CSS px per unit at zoom 1. */
const UNIT_PX = 8;

/** One of `type`, framed to fill the picture. */
const portrait = (type: string, index: number) => {
  const { width, depth, height } = getEntityType(type)!.size;
  // An isometric box is this wide and tall on screen, in units.
  const across = (width + depth) * Math.SQRT1_2;
  const down = (width + depth) * 0.41 + height * 0.82;
  const zoom = (PICTURE.fit * Math.min(PICTURE.width / across, PICTURE.height / down)) / UNIT_PX;
  // Aimed at the middle of the box rather than the ground under it.
  return `%%{ camera: ${-height / 2},${-height / 2},${zoom.toFixed(3)},0 }%%\n${type} picture${index}`;
};

export const createLibrary = ({ list, diagram, view, add, look }: LibraryOptions) => {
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
  for (const entity of entityTypeNames()) {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "tile";
    const picture = document.createElement("img");
    picture.alt = "";
    picture.draggable = false;
    pictures.set(entity, picture);
    item.append(picture, entity);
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
    (primitiveNames.includes(entity) ? grid : list).append(item);
  }
  list.append(shapes);

  /** One view, off the screen, takes every picture in turn: browsers allow few WebGL canvases. */
  const studio = document.createElement("div");
  studio.style.cssText = `position:fixed;left:-10000px;width:${PICTURE.width}px;height:${PICTURE.height}px`;
  let camera: View | undefined;
  /** The look the pictures were last taken with. */
  let taken: string | undefined;
  let queue = Promise.resolve();

  const photograph = async (options: RenderOptions) => {
    document.body.append(studio);
    for (const [index, [entity, picture]] of [...pictures].entries()) {
      const source = portrait(entity, index);
      if (camera) camera.setMap(await parse(source), options);
      else camera = await render(source, studio, { ...options, labels: false, animate: false });
      if (!camera) return;
      const old = picture.src;
      picture.src = URL.createObjectURL(await camera.exportPng());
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
