/**
 * The Library: collapsible sections, Templates then Connections first, and the rest as `librarySections` orders them,
 * the language sections nested in one Languages panel. Entity types,
 * pictured, are dragged onto the diagram as new nodes; the six Connections looks, drawn as
 * lines, are dragged onto the ground; a pictured template makes a new diagram when clicked.
 * Which sections are open is kept in localStorage. While there is text in the search box, only
 * the tiles it finds are listed, those in closed sections too, and nothing is kept.
 * Only the tiles listed, by an open section or a search, are pictured, those in sight first. That
 * starts in idle time, before the Library is on show, one picture at a time, and holds off while the
 * author is busy. Those saved on an earlier visit, or when the look was last used, are put on their
 * tiles first, without waiting.
 * Items carry `data-lesson="library-item:<name>"`, so a lesson can point at and drag from them.
 */
import {
  type Edit,
  getEntityType,
  librarySections,
  type LinkOperator,
  type MapLink,
  type MarinerMap,
  parse,
  type Point,
  roundPoint,
  type RenderOptions,
  type SectionGroup,
  type SectionName,
  type View,
} from "mariner-js";
import { pictureName, type SavedPictures } from "./saved-pictures.ts";
import { LINE_LENGTH, type Studio } from "./studio.ts";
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
const OPEN_AT_FIRST: ReadonlySet<string> = new Set(["Standard", "Shapes", "Connections"]);

/** Marks a type that can hold other things, in the top right of its tile. */
const HOLDS_LABEL = `<span class="tile-holds" aria-hidden="true">Nestable</span>`;

/** How far a pointer has to move before its gesture is a drag rather than a click. */
const DRAG_PX = 4;

const CHEVRON = `<svg viewBox="0 0 12 12" aria-hidden="true" width="10" height="10"><path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/** How often to look again whether the author is still busy. */
const BUSY_MS = 100;

/** Calls back once the browser has nothing better to do. Not every browser can say. */
const whenIdle = (done: () => void) => {
  if ("requestIdleCallback" in window) requestIdleCallback(done);
  else setTimeout(done, 50);
};

/** A tile's picture, and how to take it. */
interface TilePicture {
  readonly image: HTMLImageElement;
  /** The Source it is a picture of. */
  readonly source: string;
  /** None if it is no longer `wanted` when its turn comes. */
  take(options: RenderOptions, wanted: () => boolean): Promise<Blob | undefined>;
  /** The look it was last taken with, or failed to be. */
  taken?: string;
  /** The look it was last looked for with, among those saved. */
  sought?: string;
  failed?: boolean;
}

/** A tile, and what a search finds it by. */
interface LibraryItem {
  readonly tile: HTMLElement;
  readonly names: readonly string[];
}

/** What a search finds an entity type by: what is typed in the Source, and a product's own name. */
const typeNames = (entity: string): string[] => {
  const { name } = getEntityType(entity)!;
  return name ? [entity, name] : [entity];
};

/** A panel of the Library, as `createSection` makes it. */
interface Section {
  readonly card: HTMLElement;
  readonly grid: HTMLElement;
  /** Opens or closes it, without remembering that. */
  setOpen(open: boolean): void;
  /** Lists what `query` finds, and says whether it found any. */
  search(query: string): boolean;
  /** The panels inside it, if it is a group. */
  readonly nested: readonly Section[];
}

/**
 * A titled card that its heading opens and closes: of tiles, or, for a group, of the panels in it.
 * `opened` is told when it opens later.
 */
const createSection = (
  name: string,
  items: readonly LibraryItem[],
  opened: () => void,
  nested: readonly Section[] = [],
): Section => {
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
  toggle.title = `Show or hide ${name}`;
  heading.append(toggle);
  const grid = document.createElement("div");
  // A group's panels stack; a panel's tiles are a grid.
  grid.className = nested.length ? "library-nested" : "tiles";
  grid.id = `library-${id}`;
  toggle.setAttribute("aria-controls", grid.id);
  grid.append(...items.map((item) => item.tile), ...nested.map((panel) => panel.card));
  card.append(heading, grid);
  const kept = localStorage.getItem(key);
  let open = kept === null ? OPEN_AT_FIRST.has(name) : kept === "open";
  let searching = false;
  const show = () => {
    grid.hidden = !open && !searching;
    toggle.setAttribute("aria-expanded", `${!grid.hidden}`);
    // What a search finds is always on show.
    toggle.disabled = searching;
  };
  show();
  /** Shows or hides the tiles, without remembering it. */
  const setOpen = (to: boolean) => {
    open = to;
    show();
    if (open) opened();
  };
  /** Lists only the tiles with `query` in a name, open or not, and says whether there are any. With no query, all is as it was. */
  const search = (query: string) => {
    searching = query !== "";
    for (const { tile, names } of items) tile.hidden = !names.some((text) => text.toLowerCase().includes(query));
    // Every panel searches, not only until one is found, so that each shows what it holds.
    const nestedFound = nested.map((panel) => panel.search(query)).some(Boolean);
    card.hidden = !nestedFound && items.every(({ tile }) => tile.hidden);
    show();
    return !card.hidden;
  };
  toggle.addEventListener("click", () => {
    setOpen(!open);
    localStorage.setItem(key, open ? "open" : "closed");
  });
  return { card, grid, setOpen, search, nested };
};

export interface LibraryOptions {
  /** Where the types are listed. */
  readonly list: HTMLElement;
  readonly search: HTMLInputElement;
  /** Says what to do with the tiles, or that a search found none. */
  readonly hint: HTMLElement;
  /** Where they can be dropped. */
  readonly diagram: HTMLElement;
  view(): View | undefined;
  add(edit: Edit): void;
  /** Opens a complete template as a new diagram. */
  load(template: { readonly name: string; readonly source: string }): void;
  /** Takes the pictures. */
  readonly studio: Studio;
  /** Keeps them for later. */
  readonly saved: SavedPictures;
  /** Parses a template in its turn; `undefined` if it is no longer `wanted` then. */
  parse(source: string, wanted: () => boolean): Promise<MarinerMap | undefined>;
  /** What the diagram is drawn with, which the pictures follow. */
  look(): RenderOptions;
  /** Whether the author is in the middle of something that taking a picture would interrupt. */
  busy(): boolean;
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

export const createLibrary = ({
  list,
  search,
  hint,
  diagram,
  view,
  add,
  load,
  look,
  busy,
  studio,
  saved,
  parse: parseTemplate,
}: LibraryOptions) => {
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

  /** A tile is being dragged. */
  let carrying = false;

  /**
   * Makes a tile that is dragged from the list and released over the diagram. With `onClick`, a click
   * (or Enter or Space) does that instead; the click that ends a drag does not.
   */
  const tile = (
    label: string,
    lessonName: string | undefined,
    release: (x: number, y: number) => void,
    onClick?: () => void,
  ) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "tile";
    if (lessonName) item.dataset.lesson = `library-item:${lessonName}`;
    item.append(label);
    item.title = `Drag ${label} onto the diagram`;
    /** Whether the gesture in hand has moved far enough to be a drag. */
    let dragged = false;
    item.addEventListener("click", () => {
      if (!dragged) onClick?.();
    });
    item.addEventListener("pointerdown", (down) => {
      if (down.button !== 0) return;
      down.preventDefault();
      // A lesson's pointer is made up, so there is nothing to capture.
      try {
        item.setPointerCapture(down.pointerId);
      } catch {}
      carrying = true;
      dragged = false;
      const ghost = document.createElement("div");
      ghost.className = "ghost badge badge-outline bg-base-100 font-mono shadow-md";
      ghost.textContent = label;
      const follow = ({ clientX, clientY }: PointerEvent) => {
        if (Math.hypot(clientX - down.clientX, clientY - down.clientY) > DRAG_PX) dragged = true;
        Object.assign(ghost.style, { left: `${clientX + 8}px`, top: `${clientY + 8}px` });
      };
      follow(down);
      document.body.append(ghost);
      const gesture = new AbortController();
      const { signal } = gesture;
      const finish = () => {
        gesture.abort();
        carrying = false;
        ghost.remove();
      };
      item.addEventListener("pointermove", follow, { signal });
      item.addEventListener(
        "pointerup",
        (up) => {
          finish();
          release(up.clientX, up.clientY);
          // The click, if there is one, follows this release at once.
          setTimeout(() => (dragged = false));
        },
        { signal },
      );
      item.addEventListener("pointercancel", finish, { signal });
    });
    return item;
  };

  /** The centre of the diagram on screen: where a click adds, as a drop there would. */
  const centre = () => {
    const { left, top, width, height } = diagram.getBoundingClientRect();
    return { x: left + width / 2, y: top + height / 2 };
  };

  const blankPicture = () => {
    const picture = document.createElement("img");
    picture.alt = "";
    picture.draggable = false;
    return picture;
  };

  /** Every tile's picture, in the order listed. */
  const pictures: TilePicture[] = [];
  const entityTile = (entity: string) => {
    const item = tile(
      entity,
      entity,
      (x, y) => drop(entity, x, y),
      () => {
        const { x, y } = centre();
        drop(entity, x, y);
      },
    );
    // The tile shows what is typed in the Source; a product's own name is its tooltip.
    const { name } = getEntityType(entity)!;
    if (name) item.title = name;
    if (getEntityType(entity)!.holds) {
      item.insertAdjacentHTML("beforeend", HOLDS_LABEL);
      item.title = `${item.title}. Can hold other things`;
    }
    const image = blankPicture();
    const source = `${entity} picture`;
    pictures.push({
      image,
      source,
      async take(options, wanted) {
        // One Node is nothing to lay out, so it needs no worker.
        const [node] = (await parse(source)).nodes;
        return studio.take(node!, options, wanted);
      },
    });
    item.prepend(image);
    return item;
  };

  const connectionTile = (look: ConnectionLook) => {
    const place = (x: number, y: number) => {
      const at = locate(x, y);
      if (at) add(connectionAt(at, look));
    };
    const item = tile(look.name, undefined, place, () => place(centre().x, centre().y));
    // Drawn as the line would be on the ground, centred on the origin, so the picture is the line itself.
    const half = LINE_LENGTH / 2;
    const line: MapLink = {
      id: "line",
      fromPoint: { x: -half, y: 0 },
      toPoint: { x: half, y: 0 },
      path: [
        { x: -half, y: 0, z: 0 },
        { x: half, y: 0, z: 0 },
      ],
      style: look.style,
      arrows: look.arrows,
      ...(look.color && { color: look.color }),
    };
    const image = blankPicture();
    pictures.push({
      image,
      source: `${look.name} line`,
      take: (options, wanted) => studio.takeLine(line, options, wanted),
    });
    item.prepend(image);
    return item;
  };

  const templateTile = (template: (typeof templates)[number]) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "tile template-tile";
    item.dataset.template = template.id;
    item.title = `New diagram from ${template.name}`;
    const image = blankPicture();
    pictures.push({
      image,
      source: template.source,
      async take(options, wanted) {
        const map = await parseTemplate(template.source, wanted);
        return map && studio.takeMap(map, options, wanted);
      },
    });
    item.append(image, template.name);
    item.addEventListener("click", () => load(template));
    return item;
  };

  /** What a section holds besides entity types. */
  const others: Partial<Record<SectionName, () => LibraryItem[]>> = {
    Connections: () => CONNECTION_LOOKS.map((look) => ({ tile: connectionTile(look), names: [look.name] })),
    Templates: () => templates.map((template) => ({ tile: templateTile(template), names: [template.name] })),
  };
  /** Templates first, then Connections, then the rest in `librarySections` order. */
  const rank = ({ name }: { name: SectionName }) => (name === "Templates" ? 0 : name === "Connections" ? 1 : 2);
  const inOrder = librarySections().sort((a, b) => rank(a) - rank(b));
  const built = inOrder.flatMap(({ name, group, types }) => {
    const items = [
      ...types.map((entity) => ({ tile: entityTile(entity), names: typeNames(entity) })),
      ...(others[name]?.() ?? []),
    ];
    return items.length ? [{ name, group, items }] : [];
  });
  // A group is listed where its first section is, and holds all of them, in order.
  const groups = new Map<SectionGroup, Section>();
  const sections: Section[] = [];
  for (const { name, group, items } of built) {
    if (!group) {
      sections.push(createSection(name, items, () => start()));
    } else if (!groups.has(group)) {
      const inside = built
        .filter((entry) => entry.group === group)
        .map((entry) => createSection(entry.name, entry.items, () => start()));
      const panel = createSection(group, [], () => start(), inside);
      groups.set(group, panel);
      sections.push(panel);
    }
  }
  for (const { card } of sections) list.append(card);

  /** The look the pictures are to have, once there is a diagram to follow, and its options. */
  let wanted: string | undefined;
  let options: RenderOptions = {};

  /** Whether a picture's tile is one the Library lists now, on show or not: none of the panels holding it is closed. */
  const listed = ({ image }: TilePicture) => {
    for (let el: HTMLElement | null = image.closest<HTMLElement>(".tile"); el && el !== list; el = el.parentElement)
      if (el.hidden) return false;
    return true;
  };

  const inSight = ({ image }: TilePicture) => {
    if (list.hidden) return false;
    const { top, bottom } = list.getBoundingClientRect();
    const box = image.getBoundingClientRect();
    return box.bottom > top && box.top < bottom;
  };

  const put = (picture: TilePicture, shot: Blob, look: string) => {
    const { image } = picture;
    if (image.src) URL.revokeObjectURL(image.src);
    image.src = URL.createObjectURL(shot);
    picture.failed = false;
    picture.taken = look;
  };

  /** Puts those already saved on their tiles. */
  const putSaved = async (sought: readonly TilePicture[]) => {
    const look = wanted!;
    for (const picture of sought) picture.sought = look;
    const shots = await saved.find(sought.map(({ source }) => pictureName(look, source)));
    if (look !== wanted) return;
    sought.forEach((picture, i) => {
      const shot = shots[i];
      if (shot) put(picture, shot, look);
    });
  };

  const photograph = async (picture: TilePicture) => {
    const look = wanted!;
    const name = pictureName(look, picture.source);
    const current = () => look === wanted && listed(picture);
    try {
      const shot = await picture.take(options, current);
      // Of a look since dropped, or of a section since closed.
      if (!shot || look !== wanted) return;
      put(picture, shot, look);
      void saved.save(name, shot);
    } catch (error) {
      picture.failed = true;
      picture.taken = look;
      console.warn("Couldn't picture a Library tile", error);
    }
  };

  let running = false;
  /** Ends the wait there is, if there is one. */
  let wake = () => {};
  /** Waits for `until` to call back, and says whether it did: `wake` may come first. */
  const wait = (until: (done: () => void) => void) =>
    new Promise<boolean>((resolve) => {
      wake = () => resolve(false);
      until(() => resolve(true));
    });

  /** Puts on the pictures saved, then takes those still wanting, one at a time, choosing afresh after every wait. */
  const run = async () => {
    let idle = false;
    for (;;) {
      const wanting = pictures.filter((picture) => picture.taken !== wanted && listed(picture));
      const unsought = wanting.filter((picture) => picture.sought !== wanted);
      if (unsought.length) {
        await putSaved(unsought);
        continue;
      }
      const seen = wanting.find(inSight);
      const next = seen ?? wanting[0];
      if (!next) break;
      if (busy() || carrying) {
        idle = false;
        await wait((done) => setTimeout(done, BUSY_MS));
      } else if (!seen && !idle) idle = await wait(whenIdle);
      else {
        idle = false;
        await photograph(next);
      }
    }
    running = false;
  };

  /** Call when there may be more to picture, or it may be more urgent. */
  const start = () => {
    if (wanted === undefined) return;
    wake();
    if (running) return;
    running = true;
    void run();
  };

  /** Opens each panel holding `element`, from the outside in. */
  const openAround = (panels: readonly Section[], element: HTMLElement) => {
    for (const panel of panels) {
      if (!panel.grid.contains(element)) continue;
      panel.setOpen(true);
      openAround(panel.nested, element);
    }
  };

  const instruction = hint.textContent;
  const find = () => {
    const query = search.value.trim().toLowerCase();
    const found = sections.filter((section) => section.search(query));
    hint.textContent = found.length ? instruction : "Nothing matches.";
    list.scrollTop = 0;
    start();
  };
  search.addEventListener("input", find);

  return {
    /**
     * Clears the search and opens the section an element is in, if it is in one, for a lesson to
     * point at. What the user chose stays remembered.
     */
    reveal(element: HTMLElement) {
      if (!sections.some(({ grid }) => grid.contains(element))) return;
      if (search.value) {
        search.value = "";
        find();
      }
      openAround(sections, element);
    },
    /**
     * Takes the pictures wanting, all of them again if the diagram's look has changed.
     * Call when it may have, and when the list comes on show.
     */
    refresh() {
      options = look();
      wanted = JSON.stringify(options);
      // One that failed is tried again only for someone looking.
      if (!list.hidden) for (const picture of pictures) if (picture.failed) delete picture.taken;
      start();
    },
  };
};
