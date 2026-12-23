/**
 * Saved diagrams: the list of them, renaming, copying and deleting them, the one that is open and
 * when it is saved, and which one opens on load, with the welcome modal over it or not. Takes its
 * storage as a parameter, so it runs without a browser; `diagram-storage.ts` is the browser's. A
 * diagram is only removed when the user asks.
 */
import { isShareLink } from "./share.ts";

export interface SavedDiagram {
  readonly id: string;
  readonly name: string;
  readonly source: string;
  /** The renderer picked in the dropdown; empty for the one the text asks for. */
  readonly renderer: string;
  readonly picture?: Blob;
  /** Times in ms: when it was made, and when its Source or renderer last changed. */
  readonly made: number;
  readonly edited: number;
}

export interface DiagramStorage {
  all(): Promise<SavedDiagram[]>;
  get(id: string): Promise<SavedDiagram | undefined>;
  add(diagram: SavedDiagram): Promise<void>;
  delete(id: string): Promise<void>;
  /** Replaces one with what `change` makes of it, as one step. `undefined` if there is none. */
  update(id: string, change: (was: SavedDiagram) => SavedDiagram): Promise<SavedDiagram | undefined>;
}

export type NewDiagram = Pick<SavedDiagram, "name" | "source" | "renderer">;

export const createDiagrams = (storage: DiagramStorage, now: () => number = Date.now) => {
  const create = async (
    { name, source, renderer, picture }: NewDiagram & Pick<SavedDiagram, "picture">,
    id: string = crypto.randomUUID(),
  ): Promise<SavedDiagram> => {
    const time = now();
    const diagram = { id, name, source, renderer, ...(picture && { picture }), made: time, edited: time };
    await storage.add(diagram);
    return diagram;
  };
  /** A separate diagram like this one, named after it. */
  const copy = ({ name, ...of }: NewDiagram & Pick<SavedDiagram, "picture">) => create({ ...of, name: `${name} copy` });
  return {
    /** Newest edit first. */
    list: async (): Promise<SavedDiagram[]> => (await storage.all()).sort((a, b) => b.edited - a.edited),
    get: (id: string) => storage.get(id),
    create,
    copy,
    /** `undefined` if it is no longer there. */
    async duplicate(id: string): Promise<SavedDiagram | undefined> {
      const of = await storage.get(id);
      return of && copy(of);
    },
    delete: (id: string) => storage.delete(id),
    rename: (id: string, name: string) => storage.update(id, (was) => ({ ...was, name })),
    /** Writes these changes into a diagram. `undefined` if it is no longer there. */
    save: (id: string, changes: Partial<Pick<SavedDiagram, "source" | "renderer" | "picture">>) =>
      storage.update(id, (was) => {
        const { source = was.source, renderer = was.renderer } = changes;
        const edited = source !== was.source || renderer !== was.renderer ? now() : was.edited;
        return { ...was, ...changes, edited };
      }),
  };
};

export type Diagrams = ReturnType<typeof createDiagrams>;

/** How long after the last change the open diagram is saved. */
export const PAUSE_MS = 600;

/** A diagram as it is opened: without an `id` it is not saved until it is changed. */
export type OpenedDiagram = NewDiagram & Partial<Pick<SavedDiagram, "id" | "picture">>;

/** Where changes a closing page may not get written are left: `localStorage`, which takes them at once. */
export type LeftStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;
const LEFT_KEY = "mariner.unsaved";
type Left = Record<string, NewDiagram>;

const readLeft = (storage: LeftStorage): Left => {
  try {
    return JSON.parse(storage.getItem(LEFT_KEY) ?? "{}") as Left;
  } catch {
    return {};
  }
};

const writeLeft = (storage: LeftStorage, left: Left) => {
  if (Object.keys(left).length) storage.setItem(LEFT_KEY, JSON.stringify(left));
  else storage.removeItem(LEFT_KEY);
};

/** Writes what a closed page left. Call before listing. A failure leaves it for next time. */
export const recover = async (diagrams: Diagrams, storage: LeftStorage) => {
  const left = readLeft(storage);
  for (const [id, diagram] of Object.entries(left)) {
    if (!(await diagrams.save(id, { source: diagram.source, renderer: diagram.renderer })))
      await diagrams.create(diagram, id);
  }
  if (Object.keys(left).length) storage.removeItem(LEFT_KEY);
};

export interface OpenDiagramOptions {
  readonly left: LeftStorage;
  /** A save was made, or another diagram opened. */
  changed(): void;
  /** A save could not be made. */
  failed(error: unknown): void;
  /** A picture of a Source drawn by `renderer`; `undefined`, or a rejection, if it can't be drawn. */
  picture(source: string, renderer: string): Promise<Blob | undefined>;
}

/** The diagram on screen, and when it is saved. */
export const createOpenDiagram = (diagrams: Diagrams, { left, changed, failed, picture }: OpenDiagramOptions) => {
  interface Held {
    id: string | undefined;
    /** Whether a diagram of that id has been made. */
    made: boolean;
    name: string;
    /** As on screen. */
    source: string;
    renderer: string;
    /** As last written, or as opened. `undefined` after a failed write. */
    kept: { readonly source: string; readonly renderer: string } | undefined;
  }
  let held: Held | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** Those with a change not known to be written. */
  const unwritten = new Set<Held>();
  /** Writes are made one at a time, so that a new diagram is only made once. */
  let writes: Promise<unknown> = Promise.resolve();

  /** Takes a diagram's picture, which is dropped if it is not `wanted` by then. */
  const photograph = async (id: string, source: string, renderer: string, wanted = () => true) => {
    try {
      const shot = await picture(source, renderer);
      if (!shot || !wanted()) return;
      await diagrams.save(id, { picture: shot });
      changed();
    } catch {
      // The last picture stays.
    }
  };
  /** A later change has a picture of its own coming. */
  const photographHeld = (of: Held, source: string, renderer: string) =>
    photograph(of.id!, source, renderer, () => of.source === source && of.renderer === renderer);

  /** Drops what a page left of a diagram. */
  const forget = (id: string) => {
    const rest = readLeft(left);
    if (!rest[id]) return;
    delete rest[id];
    writeLeft(left, rest);
  };

  const write = (of: Held) => {
    const { source, renderer, kept } = of;
    if (kept?.source === source && kept.renderer === renderer) return;
    of.kept = { source, renderer };
    writes = writes.then(async () => {
      try {
        // One deleted elsewhere is made again, rather than lose what is being typed.
        if (!of.made || !(await diagrams.save(of.id!, { source, renderer }))) {
          of.id ??= crypto.randomUUID();
          await diagrams.create({ name: of.name, source, renderer }, of.id);
          of.made = true;
        }
        if (of.source === source && of.renderer === renderer) {
          unwritten.delete(of);
          forget(of.id!);
        }
        changed();
        void photographHeld(of, source, renderer);
      } catch (error) {
        of.kept = undefined;
        failed(error);
      }
    });
  };

  /** Runs `work` after the writes so far, reporting what goes wrong. */
  const queue = (work: () => Promise<void>) => (writes = writes.then(work).catch(failed));

  /** Saves any change now. */
  const flush = () => {
    clearTimeout(timer);
    if (held) write(held);
  };

  return {
    flush,
    /** The page is going, and may not wait for a write: what is not yet written is left where `recover` finds it. */
    leave() {
      flush();
      if (!unwritten.size) return;
      const rest = readLeft(left);
      for (const of of unwritten) {
        of.id ??= crypto.randomUUID();
        const { id, name, source, renderer } = of;
        rest[id] = { name, source, renderer };
      }
      writeLeft(left, rest);
    },
    /** Opens another diagram, saving the one there was. */
    show({ id, name, source, renderer, picture: had }: OpenedDiagram) {
      flush();
      held = { id, made: id !== undefined, name, source, renderer, kept: { source, renderer } };
      // Left without one: the page was closed before it could be taken.
      if (id !== undefined && !had) void photographHeld(held, source, renderer);
      changed();
    },
    /** The Source or the renderer may have changed. */
    change(source: string, renderer: string) {
      if (!held || (source === held.source && renderer === held.renderer)) return;
      held.source = source;
      held.renderer = renderer;
      // Changed back before the pause ended is no change.
      if (held.kept?.source === source && held.kept.renderer === renderer) unwritten.delete(held);
      else unwritten.add(held);
      clearTimeout(timer);
      timer = setTimeout(flush, PAUSE_MS);
    },
    current: () => ({ id: held?.id, name: held?.name ?? "" }),
    /**
     * Removes a diagram, with any change of it still to be written, which would make it again. If it was
     * the open one, resolves to the one to `show` in its place: the last edited of the rest, or `demo`.
     * Nothing is saved in the meantime.
     */
    async delete(id: string, demo: OpenedDiagram): Promise<OpenedDiagram | undefined> {
      const open = held?.id === id ? held : undefined;
      if (open) {
        clearTimeout(timer);
        held = undefined;
      }
      const pending = [...unwritten].filter((of) => of.id === id);
      for (const of of pending) unwritten.delete(of);
      let next: OpenedDiagram | undefined;
      // After the writes already under way.
      writes = writes.then(async () => {
        try {
          await diagrams.delete(id);
        } catch (error) {
          for (const of of pending) unwritten.add(of);
          held ??= open;
          flush();
          failed(error);
          return;
        }
        forget(id);
        // Unless another has been opened since.
        if (open && !held) next = (await diagrams.list().catch(() => []))[0] ?? demo;
        else changed();
      });
      await writes;
      return next;
    },
    /** Copies a diagram: the open one as it is on screen, which is "Save a copy". */
    duplicate(id: string | undefined) {
      const open = held?.id === id ? held : undefined;
      // As it is now, not as it may be by the time of the write.
      const asShown = open && { name: open.name, source: open.source, renderer: open.renderer };
      return queue(async () => {
        if (asShown) {
          const made = await diagrams.copy(asShown);
          void photograph(made.id, made.source, made.renderer);
        } else if (id !== undefined) await diagrams.duplicate(id);
        changed();
      });
    },
    /** `id` is the open one's `current().id`, which one not yet saved hasn't: naming it saves it. */
    rename(id: string | undefined, to: string) {
      const name = to.trim();
      if (!name) return Promise.resolve();
      const open = held?.id === id ? held : undefined;
      for (const of of unwritten) if (of.id === id && id !== undefined) of.name = name;
      if (open) {
        open.name = name;
        if (!open.made) {
          open.kept = undefined;
          unwritten.add(open);
          flush();
        }
      }
      return queue(async () => {
        // A new one has its id by now.
        const target = open ? open.id : id;
        if (target !== undefined) await diagrams.rename(target, name);
        changed();
      });
    },
  };
};

/** What a reloaded tab had open. */
export type TabDiagram = { readonly id?: string | undefined; readonly name: string };

/**
 * Whether the welcome modal is shown on load: not over a share link, a reloaded tab, or the
 * developer's `nodes` and `updates` parameters.
 */
export const showsWelcome = (
  { search, hash }: { readonly search: string; readonly hash: string },
  tab: TabDiagram | undefined,
) => {
  const params = new URLSearchParams(search);
  return !tab && !isShareLink(hash) && !params.has("nodes") && !params.has("updates");
};

/**
 * Which diagram opens: `tab` is what a reloaded tab had open, `shared` the text of a share link,
 * `list` the saved ones, newest edit first.
 */
export const diagramToOpen = (
  {
    shared,
    tab,
  }: {
    readonly shared?: string | undefined;
    readonly tab?: TabDiagram | undefined;
  },
  list: readonly SavedDiagram[],
  demo: OpenedDiagram,
): OpenedDiagram => {
  const reloaded = list.find(({ id }) => id === tab?.id);
  if (reloaded) return reloaded;
  if (shared === undefined) return list[0] ?? demo;
  // The editor keeps `\n` only, so that is what was saved.
  const source = shared.replace(/\r\n?/g, "\n");
  return (
    list.find((diagram) => diagram.source === source) ?? { name: tab?.name ?? "Untitled", source: shared, renderer: "" }
  );
};
