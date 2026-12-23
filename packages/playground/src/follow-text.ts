/**
 * Keeps the diagram on screen in step with the text, where a layout takes a while and both can be
 * changed meanwhile. Only the latest text is drawn. Edits made in the view during a layout wait for
 * it, and are then made one after another. If it isn't sure what they would then be made to, they are
 * left out, and that is told.
 */
import { type Edit, editSource, type MarinerMap, ParseError, previousFor } from "mariner-js";
import { carried } from "./carry-edit.ts";

/** How many recent texts have their layouts kept. */
const REMEMBERED = 100;

/** What is on screen, and the text it was laid out from. */
export interface Shown {
  readonly map: MarinerMap;
  readonly text: string;
}

export interface FollowTextOptions {
  /** The text as it is now. */
  text(): string;
  /** Nothing until the first diagram is drawn, or while another is being opened. */
  shown(): Shown | undefined;
  /** Keeps close to `previous`, if given. Resolves to `undefined` if a later call ended it. */
  parse(source: string, previous?: MarinerMap): Promise<MarinerMap | undefined>;
  /** Puts a Map on screen, which `shown` then gives. May throw. */
  draw(map: MarinerMap, text: string): void | Promise<void>;
  /** The text can't be drawn. What was on screen stays. */
  failed(error: unknown): void;
  /** Changes the text to what an edit made of it: calls `changed`, then `refresh`. */
  write(next: string, edit: Edit): void;
  /** This many edits, which had been taken to wait for a layout, were not made. */
  lost(count: number): void;
}

export const createFollowText = ({ text, shown, parse, draw, failed, write, lost }: FollowTextOptions) => {
  /**
   * The latest Map of each recent text, so that undo and redo put nodes back where
   * they were: the text alone doesn't say where an unplaced node sat.
   */
  const layouts = new Map<string, MarinerMap>();
  /** What the next layout keeps close to: of the texts there have been, the latest with a Map. */
  let near: MarinerMap | undefined;
  let latest = 0;
  /** Whether the latest layout is still under way. */
  let laying = false;
  /** A Re-layout has been asked for, and not drawn yet. */
  let afresh = false;
  let drawing: Promise<void> = Promise.resolve();
  /** Why the latest layout came to nothing. */
  let failure: { readonly text: string; readonly message: string } | undefined;
  /** The edit that gave the text there is now, and the Map it was made on: absent if the text has changed in any other way since. */
  let made: { readonly edit: Edit; readonly on: MarinerMap } | undefined;
  /** An edit is being written, so a change of the text is its doing. */
  let writing = false;
  /** Edits yet to be made, in terms of the Map on screen. */
  let waiting: Edit[] = [];

  /** Any text may have a Map that a rename left for it, which is in terms of its ids. */
  const follow = () => (near = layouts.get(text()) ?? near);

  const drop = () => {
    const { length } = waiting;
    waiting = [];
    if (length) lost(length);
  };

  /** Throws if the edit can't be made. */
  const make = (edit: Edit, on: Shown) => {
    const next = editSource(on.text, on.map, edit);
    if (next === on.text) return;
    // A renamed node is a new one to the layout unless it is told.
    if (!layouts.has(next)) layouts.set(next, previousFor(on.map, edit));
    made = { edit, on: on.map };
    writing = true;
    try {
      write(next, edit);
    } finally {
      writing = false;
    }
  };

  /** Moves of the same Nodes, one after the other, become one: each would have a layout of its own. */
  const wait = (edit: Edit) => {
    const last = waiting.at(-1);
    const moved = ({ id, also = [] }: Edit & { type: "move" }) => [id, ...also].sort().join("\n");
    if (edit.type === "move" && last?.type === "move" && moved(edit) === moved(last)) {
      waiting[waiting.length - 1] = { ...last, dx: last.dx + edit.dx, dy: last.dy + edit.dy };
    } else waiting.push(edit);
  };

  /** Puts the edits that wait in terms of the Map just drawn, and makes those that can be until the text changes. */
  const goOn = (before: MarinerMap | undefined, fresh: boolean) => {
    const now = shown();
    if (!waiting.length || !now || !before) return;
    const by = made?.on === before ? made.edit : undefined;
    const kept = waiting.map((edit) => carried(edit, { before, after: now.map, by, fresh }));
    let gone = kept.filter((edit) => edit === "gone").length;
    waiting = kept.filter((edit) => typeof edit === "object");
    while (waiting.length && text() === now.text) {
      try {
        make(waiting.shift()!, now);
      } catch {
        gone++;
      }
    }
    if (gone) lost(gone);
  };

  const layOut = async (source: string) => {
    const run = ++latest;
    const fresh = afresh;
    laying = true;
    failure = undefined;
    follow();
    // Stale once a newer run starts, or the text moves on while this one is parsing.
    const stale = () => run !== latest || text() !== source;
    let before: MarinerMap | undefined;
    try {
      const map = await parse(source, fresh ? undefined : near).catch((error: unknown) => {
        // The text will be put right, and laid out afresh then. A layout that can't be made would fail at every edit.
        if (!stale() && !(error instanceof ParseError)) afresh = false;
        throw error;
      });
      if (!map || stale()) return;
      before = shown()?.map;
      // Only the first drawing is awaited, so that nothing comes between any other and what follows it.
      const drawn = draw(map, source);
      if (drawn) await drawn;
      layouts.delete(source);
      layouts.set(source, map);
      if (layouts.size > REMEMBERED) layouts.delete(layouts.keys().next().value!);
      if (run !== latest) return;
      near = map;
      if (fresh) afresh = false;
    } catch (error) {
      if (stale()) return;
      failure = { text: source, message: error instanceof Error ? error.message : String(error) };
      drop();
      failed(error);
      return;
    } finally {
      if (run === latest) laying = false;
    }
    goOn(before, fresh);
  };

  /** Lays out the text as it is now. On error the last diagram that worked stays on screen. */
  const refresh = () => (drawing = layOut(text()));

  /** Resolves once no layout is under way, counting any begun meanwhile. */
  const allDrawn = async () => {
    let last: Promise<void>;
    do {
      last = drawing;
      await last;
    } while (last !== drawing);
  };

  return {
    refresh,
    allDrawn,
    /** Lays the whole diagram out again instead of leaving nodes where they are. */
    relayout() {
      afresh = true;
      return refresh();
    },
    /** To be called at every change of the text. */
    changed() {
      follow();
      if (writing) return;
      made = undefined;
      drop();
    },
    /** Another diagram is being opened: nothing of the last one is kept. */
    clear() {
      drop();
      layouts.clear();
      near = made = failure = undefined;
      afresh = laying = false;
      latest++;
    },
    /**
     * Writes an edit made in the view into the text: it is "made", or "waits" for the layout under way to be
     * drawn. It can't be if the diagram is "behind" the text. Throws if the edit can't be made.
     */
    edit(edit: Edit): "made" | "waits" | "behind" {
      const now = shown();
      if (!now) return "behind";
      const current = text() === now.text;
      // A Re-layout is let finish: an edit that moves something places every Node, and would leave it nothing to do.
      if (current && !(laying && afresh)) {
        make(edit, now);
        return "made";
      }
      // The corners and sides of a Route on screen are not those of the one being found.
      if (!laying || !(current || made?.on === now.map) || edit.type === "reshape") return "behind";
      wait(edit);
      return "waits";
    },
    /** Draws any text not yet on screen, however often it changes meanwhile. Resolves to why, if it can't be drawn. */
    async settle(): Promise<string | undefined> {
      for (;;) {
        await allDrawn();
        if (failure?.text === text()) return failure.message;
        if (shown()?.text === text()) return undefined;
        await refresh();
      }
    },
  };
};
