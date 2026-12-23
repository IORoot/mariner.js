/**
 * Saved diagrams: the list of them, renaming, copying and deleting them, and which one opens on
 * load, with the welcome modal over it or not. Takes its storage as a parameter, so it runs without a
 * browser; `diagram-storage.ts` is the browser's. A diagram is only removed when the user asks.
 * `open-diagram.ts` saves the one on screen, and `diagram-files.ts` reads and writes files of them.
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

/** What is shown of a diagram in the list, which one that could not be saved has too. */
export type ListedDiagram = Omit<SavedDiagram, "made" | "edited">;

export interface DiagramStorage {
  all(): Promise<SavedDiagram[]>;
  get(id: string): Promise<SavedDiagram | undefined>;
  add(diagram: SavedDiagram): Promise<void>;
  delete(id: string): Promise<void>;
  /** Replaces one with what `change` makes of it, as one step. `undefined` if there is none. */
  update(id: string, change: (was: SavedDiagram) => SavedDiagram): Promise<SavedDiagram | undefined>;
}

export type NewDiagram = Pick<SavedDiagram, "name" | "source" | "renderer">;

/** A diagram as it is opened: without an `id` it is not saved until it is changed. */
export type OpenedDiagram = NewDiagram & Partial<Pick<SavedDiagram, "id" | "picture">>;

/** A diagram not made yet, drawn as its text says. */
export const newDiagram = (name = "Untitled", source = ""): NewDiagram => ({ name, source, renderer: "" });

/** The editor keeps `\n` only, so that is what is saved. */
export const lines = (text: string) => text.replace(/\r\n?/g, "\n");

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
  const copy = ({ name, ...original }: NewDiagram & Pick<SavedDiagram, "picture">) =>
    create({ ...original, name: `${name} copy` });
  return {
    /** Newest edit first. */
    list: async (): Promise<SavedDiagram[]> => (await storage.all()).sort((a, b) => b.edited - a.edited),
    get: (id: string) => storage.get(id),
    create,
    copy,
    /** `undefined` if it is no longer there. */
    async duplicate(id: string): Promise<SavedDiagram | undefined> {
      const original = await storage.get(id);
      return original && copy(original);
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

/**
 * The diagram a label `opens`: the saved one of that name, the last edited if there are several, else a new
 * one from the template of that name.
 */
export const diagramNamed = (
  name: string,
  list: readonly ListedDiagram[],
  templates: readonly { readonly name: string; readonly source: string }[],
): OpenedDiagram | undefined => {
  const same = (other: { readonly name: string }) => other.name.trim().toLowerCase() === name.trim().toLowerCase();
  const template = templates.find(same);
  return list.find(same) ?? (template && newDiagram(template.name, template.source));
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
  list: readonly ListedDiagram[],
  demo: OpenedDiagram,
): OpenedDiagram => {
  const reloaded = list.find(({ id }) => id === tab?.id);
  if (reloaded) return reloaded;
  if (shared === undefined) return list[0] ?? demo;
  const source = lines(shared);
  // One the tab had not saved is not another that happens to read the same.
  const matched = tab && tab.id === undefined ? undefined : list.find((diagram) => diagram.source === source);
  return matched ?? newDiagram(tab?.name, shared);
};
