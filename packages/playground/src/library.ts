/**
 * Every entity type, pictured, to drag onto the diagram as a new node, then the six
 * Connections looks, drawn as lines, to drag onto the ground. Complete pictured templates follow Shapes.
 * Items carry `data-lesson="library-item:<name>"`, so a lesson can point at and drag from them.
 */
import {
  type Edit,
  entityTypeNames,
  getEntityType,
  type LinkOperator,
  type MapLink,
  parse,
  type Point,
  primitiveNames,
  roundPoint,
  type RenderOptions,
  type View,
} from "mariner-js";
import { lineSample } from "./line-sample.ts";
import type { Studio } from "./studio.ts";
import { templates } from "./templates.ts";

/** One line in the Connections panel: its operator, and how its picture is drawn. */
export interface ConnectionLook extends Pick<MapLink, "style" | "arrows"> {
  readonly name: string;
  readonly operator: LinkOperator;
  readonly color?: string;
}

/** The six variations of a connection, in the order the panel lists them. */
export const CONNECTION_LOOKS: readonly ConnectionLook[] = [
  { name: "Solid arrow", operator: "-->", style: "solid", arrows: "forward" },
  { name: "Dashed arrow", operator: "-.->", style: "dashed", arrows: "forward" },
  { name: "Thick arrow", operator: "==>", style: "thick", arrows: "forward" },
  { name: "Double-headed", operator: "<-->", style: "solid", arrows: "both" },
  { name: "Plain line", operator: "---", style: "solid", arrows: "none" },
  { name: "Red arrow", operator: "-->", style: "solid", arrows: "forward", color: "red" },
];

export interface LibraryOptions {
  /** Where the types are listed. */
  readonly list: HTMLElement;
  /** Where they can be dropped. */
  readonly diagram: HTMLElement;
  view(): View | undefined;
  add(edit: Edit): void;
  /** Replaces the diagram with a complete template. */
  load(source: string): void;
  /** Takes the pictures. */
  readonly studio: Studio;
  /** What the diagram is drawn with, which the pictures follow. */
  look(): RenderOptions;
}

/** A straight connection with both ends on the ground, between two points, in the given look. */
export const connectionBetween = (
  from: Point,
  to: Point,
  { operator, color }: Pick<ConnectionLook, "operator" | "color">,
): Edit => ({
  type: "link",
  operator,
  ...(color && { color }),
  from: roundPoint(from),
  to: roundPoint(to),
});

/** An 8-unit line on the ground, centred under the drop, in the given look. */
export const connectionAt = ({ x, y }: Point, look: ConnectionLook): Edit =>
  connectionBetween({ x: x - 4, y }, { x: x + 4, y }, look);

export const createLibrary = ({ list, diagram, view, add, load, look, studio }: LibraryOptions) => {
  /** The diagram's view at a point on screen, if the point is on the drawing. */
  const locate = (x: number, y: number) => {
    // Only the drawing takes a drop, not the controls over it.
    const under = document.elementFromPoint(x, y);
    if (under?.tagName !== "CANVAS" || !diagram.contains(under)) return undefined;
    return view()?.locate(x, y);
  };

  const drop = (entity: string, x: number, y: number) => {
    const at = locate(x, y);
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

  /** Makes a tile that is dragged from the list and released over the diagram. */
  const tile = (label: string, lessonName: string | undefined, release: (x: number, y: number) => void) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "tile";
    if (lessonName) item.dataset["lesson"] = `library-item:${lessonName}`;
    item.append(label);
    item.addEventListener("pointerdown", (down) => {
      if (down.button !== 0) return;
      down.preventDefault();
      // A lesson's pointer is made up, so there is nothing to capture.
      try {
        item.setPointerCapture(down.pointerId);
      } catch {}
      const ghost = document.createElement("div");
      ghost.className = "ghost badge badge-outline bg-base-100 font-mono shadow-md";
      ghost.textContent = label;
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
      item.addEventListener("pointerup", (up) => (finish(), release(up.clientX, up.clientY)), { signal });
      item.addEventListener("pointercancel", finish, { signal });
    });
    return item;
  };

  /** A titled group of tiles, apart from the entity list. */
  const group = (title: string) => {
    const section = document.createElement("section");
    section.className = "shapes card card-border bg-base-200 col-span-full mt-2 gap-2 p-2";
    const heading = document.createElement("h2");
    heading.className = "text-xs font-semibold uppercase opacity-60";
    heading.textContent = title;
    const grid = document.createElement("div");
    grid.className = "tiles";
    section.append(heading, grid);
    return { section, grid };
  };

  const pictures = new Map<string, HTMLImageElement>();
  /** The plain shapes, apart and below, since they stand for nothing in particular. */
  const shapes = group("Shapes");
  for (const entity of entityTypeNames()) {
    const item = tile(entity, entity, (x, y) => drop(entity, x, y));
    const picture = document.createElement("img");
    picture.alt = "";
    picture.draggable = false;
    pictures.set(entity, picture);
    item.prepend(picture);
    (primitiveNames.includes(entity) ? shapes.grid : list).append(item);
  }
  list.append(shapes.section);

  const connections = group("Connections");
  for (const look of CONNECTION_LOOKS) {
    const item = tile(look.name, undefined, (x, y) => {
      const at = locate(x, y);
      if (at) add(connectionAt(at, look));
    });
    item.prepend(lineSample(look, look.color ?? "currentColor"));
    connections.grid.append(item);
  }
  list.append(connections.section);

  const demos = group("Templates");
  demos.section.classList.add("templates");
  const templatePictures = new Map<string, HTMLImageElement>();
  for (const template of templates) {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "tile template-tile";
    item.dataset["template"] = template.id;
    item.title = `Load ${template.name}`;
    const picture = document.createElement("img");
    picture.alt = "";
    picture.draggable = false;
    templatePictures.set(template.id, picture);
    item.append(picture, template.name);
    item.addEventListener("click", () => load(template.source));
    demos.grid.append(item);
  }
  list.append(demos.section);

  /** The look the pictures were last taken with. */
  let taken: string | undefined;
  let queue = Promise.resolve();

  const photograph = async (options: RenderOptions) => {
    // Templates are first so their larger pictures do not wait for every entity.
    for (const template of templates) {
      const picture = templatePictures.get(template.id)!;
      const shot = await studio.takeMap(await parse(template.source), options);
      const old = picture.src;
      picture.src = URL.createObjectURL(shot);
      if (old) URL.revokeObjectURL(old);
    }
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
