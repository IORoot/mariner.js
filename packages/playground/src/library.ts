/**
 * The Library: collapsible sections, in the order `librarySections` gives. Entity types,
 * pictured, are dragged onto the diagram as new nodes; the six Connections looks, drawn as
 * lines, are dragged onto the ground; a pictured template replaces the diagram when clicked.
 * Which sections are open is kept in localStorage.
 * Items carry `data-lesson="library-item:<name>"`, so a lesson can point at and drag from them.
 */
import {
  type Edit,
  getEntityType,
  librarySections,
  type LinkOperator,
  type MapLink,
  parse,
  type Point,
  roundPoint,
  type RenderOptions,
  type SectionName,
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

/** The sections that start open, until the user opens or closes them. */
const OPEN_AT_FIRST: ReadonlySet<SectionName> = new Set(["Standard", "Shapes", "Connections", "Templates"]);

const CHEVRON = `<svg viewBox="0 0 12 12" aria-hidden="true" width="10" height="10"><path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/** A titled card of tiles that its heading opens and closes. */
const createSection = (name: SectionName) => {
  const id = name.toLowerCase().replaceAll(" ", "-");
  const key = `mariner.library.${id}`;
  const card = document.createElement("section");
  card.className = "card card-border bg-base-200 gap-2 p-2";
  const heading = document.createElement("h2");
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "library-heading";
  toggle.innerHTML = CHEVRON;
  toggle.append(name);
  heading.append(toggle);
  const grid = document.createElement("div");
  grid.className = "tiles";
  grid.id = `library-${id}`;
  toggle.setAttribute("aria-controls", grid.id);
  card.append(heading, grid);
  /** Shows or hides the tiles, without remembering it. */
  const setOpen = (open: boolean) => {
    grid.hidden = !open;
    toggle.setAttribute("aria-expanded", `${open}`);
  };
  const kept = localStorage.getItem(key);
  setOpen(kept === null ? OPEN_AT_FIRST.has(name) : kept === "open");
  toggle.addEventListener("click", () => {
    const open = Boolean(grid.hidden);
    setOpen(open);
    localStorage.setItem(key, open ? "open" : "closed");
  });
  return { card, grid, setOpen };
};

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

  const blankPicture = () => {
    const picture = document.createElement("img");
    picture.alt = "";
    picture.draggable = false;
    return picture;
  };

  const pictures = new Map<string, HTMLImageElement>();
  const entityTile = (entity: string) => {
    const item = tile(entity, entity, (x, y) => drop(entity, x, y));
    // The tile shows what is typed in the Source; a product's own name is its tooltip.
    const { name } = getEntityType(entity)!;
    if (name) item.title = name;
    const picture = blankPicture();
    pictures.set(entity, picture);
    item.prepend(picture);
    return item;
  };

  const connectionTile = (look: ConnectionLook) => {
    const item = tile(look.name, undefined, (x, y) => {
      const at = locate(x, y);
      if (at) add(connectionAt(at, look));
    });
    item.prepend(lineSample(look, look.color ?? "currentColor"));
    return item;
  };

  const templatePictures = new Map<string, HTMLImageElement>();
  const templateTile = (template: (typeof templates)[number]) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "tile template-tile";
    item.dataset["template"] = template.id;
    item.title = `Load ${template.name}`;
    const picture = blankPicture();
    templatePictures.set(template.id, picture);
    item.append(picture, template.name);
    item.addEventListener("click", () => load(template.source));
    return item;
  };

  /** What a section holds besides entity types. */
  const others: Partial<Record<SectionName, () => HTMLElement[]>> = {
    Connections: () => CONNECTION_LOOKS.map(connectionTile),
    Templates: () => templates.map(templateTile),
  };
  const sections = librarySections().flatMap(({ name, types }) => {
    const tiles = [...types.map(entityTile), ...(others[name]?.() ?? [])];
    if (!tiles.length) return [];
    const section = createSection(name);
    section.grid.append(...tiles);
    list.append(section.card);
    return [section];
  });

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
    /** Opens the section an element is in, if it is in one, for a lesson to point at. What the user chose stays remembered. */
    reveal(element: HTMLElement) {
      sections.find(({ grid }) => grid.contains(element))?.setOpen(true);
    },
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
