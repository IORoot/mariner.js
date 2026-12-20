import { Effect, Schema } from "effect";
import { EntityRegistry } from "./entities.ts";
import { ParseError } from "./errors.ts";
import { layout, type Memory } from "./layout.ts";
import type { MarinerMap } from "./map.ts";
import { parseDocument } from "./parser.ts";
import { MapSchema } from "./schema.ts";

/** How long the two steps of one `parse` took, in ms. */
export interface ParseTimings {
  readonly parseMs: number;
  readonly layoutMs: number;
}

// Beside the Map rather than in it: the Map is public JSON about the diagram only.
const timings = new WeakMap<MarinerMap, ParseTimings>();

/** The timings of the `parse` call that made this Map object, if one did. */
export const parseTimings = (map: MarinerMap): ParseTimings | undefined => timings.get(map);

/** For a Map made from a parsed one: it reports the same timings. */
export const keepTimings = (from: MarinerMap, to: MarinerMap): void => {
  const known = timings.get(from);
  if (known) timings.set(to, known);
};

export interface ParseOptions {
  /**
   * The Map this text was edited from. Nodes it has stay where they were; leave
   * it out for a fresh layout.
   */
  readonly previous?: MarinerMap;
}

// So that the next layout, or a view edit, can work back from a Map's positions.
const memories = new WeakMap<MarinerMap, Memory>();

/** A Map that `parse` didn't make is taken to have no nudges, shifts or anchors. */
export const memoryOf = (map: MarinerMap): Memory =>
  memories.get(map) ?? { nudges: new Map(), shifts: new Map(), anchors: new Map() };

export const remember = (map: MarinerMap, memory: Memory): void => void memories.set(map, memory);

const pipeline = (source: string, { previous }: ParseOptions) =>
  Effect.gen(function* () {
    const started = performance.now();
    const document = yield* parseDocument(source);
    const parsed = performance.now();
    const registry = yield* EntityRegistry;
    const before = previous && { map: previous, ...memoryOf(previous) };
    const laidOut = yield* Effect.promise(() => layout(document, registry, before));
    if (laidOut.positionError) {
      // Reported where the offending connection reference is written, as the parser does.
      const lines = source.slice(0, laidOut.positionError.at).split("\n");
      return yield* Effect.fail(new ParseError(laidOut.positionError.message, lines.length, lines.at(-1)!.length + 1));
    }
    const parseMs = parsed - started;
    const layoutMs = performance.now() - parsed;
    // A Map that fails its own schema is a bug in the library, not in the Source.
    const map: MarinerMap = yield* Effect.orDie(Schema.decodeUnknownEffect(MapSchema)(laidOut.map));
    const nudged = document.nodes.flatMap(({ id, placement: { nudge } }) => (nudge ? [[id.text, nudge] as const] : []));
    memories.set(map, { nudges: new Map(nudged), shifts: laidOut.shifts, anchors: laidOut.anchors });
    timings.set(map, { parseMs, layoutMs });
    return map;
  });

/** Turns Source text into a laid-out Map. Rejects with a `ParseError`. */
export const parse = (source: string, options: ParseOptions = {}): Promise<MarinerMap> =>
  Effect.runPromise(pipeline(source, options));
