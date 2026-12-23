import { Effect, Schema } from "effect";
import { EntityRegistry } from "./entities.ts";
import { layout, type Memory } from "./layout.ts";
import type { MarinerMap } from "./map.ts";
import { parseDocument } from "./parser.ts";
import { MapSchema } from "./schema.ts";

/** What the two steps of one `parse` took: ms, and the work of finding Routes. */
export interface ParseTimings {
  readonly parseMs: number;
  readonly layoutMs: number;
  /**
   * Steps of the search for this Map's Routes, over all Links; 0 if they were
   * already known. Steady from run to run, where a time is not.
   */
  readonly statesSearched: number;
}

// Beside the Map rather than in it: the Map is public JSON about the diagram only.
const timings = new WeakMap<MarinerMap, ParseTimings>();

/** The timings of the `parse` call that made this Map object, or the one it was made from for show. */
export const parseTimings = (map: MarinerMap): ParseTimings | undefined => timings.get(map);

/** For a Map made from a parsed one: it reports the same timings, but for what finding its own Routes took. */
export const keepTimings = (from: MarinerMap, to: MarinerMap, statesSearched?: number): void => {
  const known = timings.get(from);
  if (known) timings.set(to, { ...known, ...(statesSearched !== undefined && { statesSearched }) });
};

export interface ParseOptions {
  /**
   * The Map this text was edited from. Nodes it has stay where they were, and
   * so do Routes if nothing that decides them has changed; leave it out for a
   * fresh layout.
   */
  readonly previous?: MarinerMap;
}

// So that the next layout, or a view edit, can work back from a Map's positions.
const memories = new WeakMap<MarinerMap, Memory>();

/** A Map that `parse` didn't make is taken to have no nudges, shifts or anchors, and is always laid out again. */
export const memoryOf = (map: MarinerMap): Memory =>
  memories.get(map) ?? { nudges: new Map(), shifts: new Map(), anchors: new Map() };

export const remember = (map: MarinerMap, memory: Memory): void => void memories.set(map, memory);

/** A Map and all that is kept beside it, as plain data: a Map copied by itself loses the rest. */
export interface MapCopy {
  readonly map: MarinerMap;
  readonly memory: Memory;
  readonly timings?: ParseTimings;
}

/** What to send to another thread, for `fromCopy` to make a Map of there. */
export const toCopy = (map: MarinerMap): MapCopy => {
  const known = timings.get(map);
  return { map, memory: memoryOf(map), ...(known && { timings: known }) };
};

/** The Map that was copied, as good as the first one for `previous` and `parseTimings`. */
export const fromCopy = ({ map, memory, timings: known }: MapCopy): MarinerMap => {
  remember(map, memory);
  if (known) timings.set(map, known);
  return map;
};

const pipeline = (source: string, { previous }: ParseOptions) =>
  Effect.gen(function* () {
    const started = performance.now();
    const document = yield* parseDocument(source);
    const parsed = performance.now();
    const registry = yield* EntityRegistry;
    const before = previous && { map: previous, ...memoryOf(previous) };
    const laidOut = yield* Effect.promise(() => layout(document, registry, before));
    const parseMs = parsed - started;
    const layoutMs = performance.now() - parsed;
    // A Map that fails its own schema is a bug in the library, not in the Source.
    const map: MarinerMap = yield* Effect.orDie(Schema.decodeUnknownEffect(MapSchema)(laidOut.map));
    const nudged = document.nodes.flatMap(({ id, placement: { nudge } }) => (nudge ? [[id.text, nudge] as const] : []));
    memories.set(map, {
      nudges: new Map(nudged),
      shifts: laidOut.shifts,
      anchors: laidOut.anchors,
      decided: laidOut.decided,
    });
    timings.set(map, { parseMs, layoutMs, statesSearched: laidOut.statesSearched });
    return map;
  });

/** Turns Source text into a laid-out Map. Rejects with a `ParseError`. */
export const parse = (source: string, options: ParseOptions = {}): Promise<MarinerMap> =>
  Effect.runPromise(pipeline(source, options));

/** Rejects with the `ParseError` that `parse` would, without laying anything out. */
export const check = (source: string): Promise<void> => Effect.runPromise(Effect.asVoid(parseDocument(source)));
