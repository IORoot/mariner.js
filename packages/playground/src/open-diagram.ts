/**
 * The diagram on screen, and when it is saved. Work that can't be saved, or not yet, is held as
 * unsaved: it is listed and reopened as it was left, goes into "Download all", and is left in
 * `localStorage` for the next load. There is one record of it for each diagram.
 */
import { markdownOf } from "./diagram-files.ts";
import { type Diagrams, type ListedDiagram, lines, type NewDiagram, type OpenedDiagram } from "./saved-diagrams.ts";

/** How long after the last change the open diagram is saved. */
export const PAUSE_MS = 600;

/** Where changes that may not get written are left: `localStorage`, which takes them at once. */
export type UnsavedStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;
const UNSAVED_KEY = "mariner.unsaved";
type Unsaved = Record<string, NewDiagram>;

const readUnsaved = (storage: UnsavedStorage): Unsaved => {
  try {
    return JSON.parse(storage.getItem(UNSAVED_KEY) ?? "{}") as Unsaved;
  } catch {
    return {};
  }
};

/** Where this is off or full too, what is there stays as it was. */
const writeUnsaved = (storage: UnsavedStorage, unsaved: Unsaved) => {
  try {
    if (Object.keys(unsaved).length) storage.setItem(UNSAVED_KEY, JSON.stringify(unsaved));
    else storage.removeItem(UNSAVED_KEY);
  } catch {
    // It is still held as unsaved while the page is open.
  }
};

/** Drops what was left of a diagram. */
const forget = (storage: UnsavedStorage, id: string) => {
  const rest = readUnsaved(storage);
  if (!rest[id]) return;
  delete rest[id];
  writeUnsaved(storage, rest);
};

/** Writes what a closed page left. Call before listing. What fails is left for next time. */
export const recover = async (diagrams: Diagrams, storage: UnsavedStorage) => {
  for (const [id, diagram] of Object.entries(readUnsaved(storage))) {
    if (!(await diagrams.save(id, { source: diagram.source, renderer: diagram.renderer })))
      await diagrams.create(diagram, id);
    forget(storage, id);
  }
};

export interface OpenDiagramOptions {
  readonly unsaved: UnsavedStorage;
  /** The list may have changed: a save was made or failed, or another diagram opened. */
  changed(): void;
  /** A save could not be made. */
  failed(error: unknown): void;
  /** A picture of a Source drawn by `renderer`; `undefined`, or a rejection, if it can't be drawn. */
  picture(source: string, renderer: string): Promise<Blob | undefined>;
}

export const createOpenDiagram = (diagrams: Diagrams, { unsaved, changed, failed, picture }: OpenDiagramOptions) => {
  interface Held {
    id: string | undefined;
    /** Whether a diagram of that id has been made. */
    made: boolean;
    name: string;
    /** As on screen. */
    source: string;
    renderer: string;
    /** As last written or being written, or as opened. `undefined` after a failed write. */
    written: { readonly source: string; readonly renderer: string } | undefined;
  }
  let held: Held | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** Those with a change not known to be written, no two of one diagram. */
  const unwritten = new Set<Held>();
  /** Writes are made one at a time, so that a new diagram is only made once. */
  let writes: Promise<unknown> = Promise.resolve();

  const unwrittenOf = (id: string | undefined) =>
    id === undefined ? undefined : [...unwritten].find((entry) => entry.id === id);

  /** Leaves these where `recover` finds them, giving an id to any without one. */
  const leaveUnsaved = (entries: Iterable<Held>) => {
    const rest = readUnsaved(unsaved);
    for (const entry of entries) {
      entry.id ??= crypto.randomUUID();
      const { id, name, source, renderer } = entry;
      rest[id] = { name, source, renderer };
    }
    writeUnsaved(unsaved, rest);
  };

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
  const photographHeld = (entry: Held, source: string, renderer: string) =>
    photograph(entry.id!, source, renderer, () => entry.source === source && entry.renderer === renderer);

  const write = (entry: Held) => {
    const { source, renderer, written } = entry;
    if (written?.source === source && written.renderer === renderer) return;
    entry.written = { source, renderer };
    writes = writes.then(async () => {
      try {
        // One deleted elsewhere is made again, rather than lose what is being typed.
        if (!entry.made || !(await diagrams.save(entry.id!, { source, renderer }))) {
          entry.id ??= crypto.randomUUID();
          await diagrams.create({ name: entry.name, source, renderer }, entry.id);
          entry.made = true;
        }
        if (entry.source === source && entry.renderer === renderer) {
          unwritten.delete(entry);
          forget(unsaved, entry.id!);
        }
        changed();
        void photographHeld(entry, source, renderer);
      } catch (error) {
        entry.written = undefined;
        // Even if it was changed back meanwhile, what is stored is not known to be that.
        unwritten.add(entry);
        leaveUnsaved([entry]);
        failed(error);
        changed();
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

  /**
   * Every diagram: the saved ones, newest edit first, each as it was left where that is not saved,
   * after any that have never been saved.
   */
  const list = async (): Promise<ListedDiagram[]> => {
    const stored = await diagrams.list().catch((error: unknown) => (failed(error), []));
    const all = new Map<string, ListedDiagram>(stored.map((diagram) => [diagram.id, diagram]));
    const newer: ListedDiagram[] = [];
    const overlay = (id: string, { name, source, renderer }: NewDiagram) => {
      const was = all.get(id);
      if (was) all.set(id, { ...was, name, source, renderer });
      else newer.push({ id, name, source, renderer });
    };
    const leftBehind = readUnsaved(unsaved);
    for (const entry of unwritten) if (entry.id !== undefined) delete leftBehind[entry.id];
    for (const [id, diagram] of Object.entries(leftBehind)) overlay(id, diagram);
    for (const entry of unwritten) if (entry.id !== undefined) overlay(entry.id, entry);
    return [...newer.reverse(), ...all.values()];
  };

  return {
    flush,
    list,
    /** "Download all": every diagram as one Markdown file. `undefined` if there are none. */
    async backup(): Promise<string | undefined> {
      flush();
      await writes;
      // One changed since has no id to be listed by.
      const all = [...[...unwritten].filter((entry) => entry.id === undefined), ...(await list())];
      return all.length ? markdownOf(all) : undefined;
    },
    /** The page is going, and may not wait for a write: what is not yet written is left where `recover` finds it. */
    leave() {
      flush();
      if (!unwritten.size) return;
      leaveUnsaved(unwritten);
      // A new one has its id now, which a reload is to know.
      changed();
    },
    /**
     * Opens another diagram, saving the one there was. Returns what to put on screen, which is the
     * unsaved work on it if there is any.
     */
    show({ id, name, source, renderer, picture: had }: OpenedDiagram): OpenedDiagram {
      flush();
      held = unwrittenOf(id) ?? {
        id,
        made: id !== undefined,
        name,
        source,
        renderer,
        written: { source, renderer },
      };
      // Left without one: the page was closed before it could be taken.
      if (id !== undefined && !had && !unwritten.has(held)) void photographHeld(held, source, renderer);
      changed();
      return { ...(id !== undefined && { id }), name: held.name, source: held.source, renderer: held.renderer };
    },
    /** The Source or the renderer may have changed. */
    change(source: string, renderer: string) {
      if (!held || (source === held.source && renderer === held.renderer)) return;
      held.source = source;
      held.renderer = renderer;
      // Changed back before the pause ended is no change.
      if (held.written?.source === source && held.written.renderer === renderer) unwritten.delete(held);
      else unwritten.add(held);
      clearTimeout(timer);
      timer = setTimeout(flush, PAUSE_MS);
    },
    current: () => ({ id: held?.id, name: held?.name ?? "" }),
    /**
     * Saves imported or pasted diagrams, the first as the newest. Resolves to the first, to `show`,
     * and whether every one is `safe`: saved, or else left for the next load.
     */
    async keep(found: readonly NewDiagram[]): Promise<{ first: OpenedDiagram; safe: boolean }> {
      flush();
      const entries = found.map(({ name, source, renderer }) => ({
        id: crypto.randomUUID(),
        made: false,
        name,
        source: lines(source),
        renderer,
        written: undefined,
      }));
      for (const entry of [...entries].reverse()) {
        unwritten.add(entry);
        write(entry);
      }
      await writes;
      const leftBehind = readUnsaved(unsaved);
      const { id, name, source, renderer } = entries[0]!;
      return {
        first: { id, name, source, renderer },
        safe: entries.every((entry) => !unwritten.has(entry) || entry.id in leftBehind),
      };
    },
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
      const pending = unwrittenOf(id);
      if (pending) unwritten.delete(pending);
      let next: OpenedDiagram | undefined;
      // After the writes already under way.
      writes = writes.then(async () => {
        try {
          // One that was never saved is not there to remove.
          if (!pending || pending.made) await diagrams.delete(id);
        } catch (error) {
          if (pending) unwritten.add(pending);
          held ??= open;
          flush();
          failed(error);
          return;
        }
        // A write under way when this began may have failed since, and held it again.
        const again = unwrittenOf(id);
        if (again) unwritten.delete(again);
        forget(unsaved, id);
        // Unless another has been opened since.
        if (open && !held) next = (await list())[0] ?? demo;
        else changed();
      });
      await writes;
      return next;
    },
    /** Copies a diagram: the open one as it is on screen, which is "Save a copy". */
    duplicate(id: string | undefined) {
      const entry = held?.id === id ? held : unwrittenOf(id);
      // As it is now, not as it may be by the time of the write.
      const asShown = entry && { name: entry.name, source: entry.source, renderer: entry.renderer };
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
      const pending = unwrittenOf(id);
      if (pending) pending.name = name;
      if (open) {
        open.name = name;
        if (!open.made) {
          open.written = undefined;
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
