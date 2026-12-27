import { Effect, Schema } from "effect";
import { EntityRegistry } from "./entities.ts";
import { layout, type Memory } from "./layout.ts";
import { parseLevels } from "./levels.ts";
import type { MapLayer, MapLevel, MarinerMap } from "./map.ts";
import { parseDocument } from "./parser.ts";
import type { Document } from "./syntax.ts";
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

// So that the next layout, or a view edit, can work back from a Map's positions, or a Layer's.
const memories = new WeakMap<MarinerMap | MapLayer, Memory>();

/** A Map that `parse` didn't make is taken to have no nudges, shifts or anchors, and is always laid out again. */
export const memoryOf = (map: MarinerMap | MapLayer): Memory =>
  memories.get(map) ?? { nudges: new Map(), shifts: new Map(), anchors: new Map() };

export const remember = (map: MarinerMap | MapLayer, memory: Memory): void => void memories.set(map, memory);

/** A Map of one Layer of `map`, with what is remembered of its layout. */
export const layerMap = (map: MarinerMap, layer: MapLayer): MarinerMap => {
  const { levels: _, ...rest } = map;
  const made = { ...rest, nodes: layer.nodes, links: layer.links };
  remember(made, memoryOf(layer));
  return made;
};

/** A Map and all that is kept beside it, as plain data: a Map copied by itself loses the rest. */
export interface MapCopy {
  readonly map: MarinerMap;
  readonly memory: Memory;
  /** Of each Layer, Level by Level. */
  readonly layers?: readonly (readonly Memory[])[];
  readonly timings?: ParseTimings;
}

/** What to send to another thread, for `fromCopy` to make a Map of there. */
export const toCopy = (map: MarinerMap): MapCopy => {
  const known = timings.get(map);
  const layers = map.levels?.map((level) => level.layers.map(memoryOf));
  return { map, memory: memoryOf(map), ...(layers && { layers }), ...(known && { timings: known }) };
};

/** The Map that was copied, as good as the first one for `previous` and `parseTimings`. */
export const fromCopy = ({ map, memory, layers, timings: known }: MapCopy): MarinerMap => {
  remember(map, memory);
  for (const [i, level] of (map.levels ?? []).entries()) {
    for (const [j, layer] of level.layers.entries()) remember(layer, layers![i]![j]!);
  }
  if (known) timings.set(map, known);
  return map;
};

/** One diagram's statements laid out as a Map, keeping close to `previous`. */
const laidOutMap = (document: Document, previous: MarinerMap | undefined) =>
  Effect.gen(function* () {
    const registry = yield* EntityRegistry;
    const before = previous && { map: previous, ...memoryOf(previous) };
    const laidOut = yield* Effect.promise(() => layout(document, registry, before));
    // A Map that fails its own schema is a bug in the library, not in the Source.
    const map: MarinerMap = yield* Effect.orDie(Schema.decodeUnknownEffect(MapSchema)(laidOut.map));
    const nudged = document.nodes.flatMap(({ id, placement: { nudge } }) => (nudge ? [[id.text, nudge] as const] : []));
    memories.set(map, {
      nudges: new Map(nudged),
      shifts: laidOut.shifts,
      anchors: laidOut.anchors,
      decided: laidOut.decided,
    });
    return { map, statesSearched: laidOut.statesSearched };
  });

/** A Level's first Layer in `previous`, as a Map; else all of `previous`, for the Nodes it has of this Level. */
const levelIn = (previous: MarinerMap | undefined, name: string): MarinerMap | undefined => {
  const layer = previous?.levels?.find((level) => level.name === name)?.layers[0];
  if (!layer) return previous;
  const map: MarinerMap = { version: 1, nodes: layer.nodes, links: layer.links };
  remember(map, memoryOf(layer));
  return map;
};

const pipeline = (source: string, { previous }: ParseOptions) =>
  Effect.gen(function* () {
    const started = performance.now();
    const sections = yield* parseLevels(source);
    const document = sections ? undefined : yield* parseDocument(source);
    const parsed = performance.now();

    let statesSearched = 0;
    const lay = (document: Document, near: MarinerMap | undefined) =>
      Effect.map(laidOutMap(document, near), (result) => {
        statesSearched += result.statesSearched;
        return result.map;
      });
    let map: MarinerMap;
    if (!sections) map = yield* lay(document!, previous);
    else {
      const levels: MapLevel[] = [];
      let first: MarinerMap | undefined;
      for (const { name, layers } of sections) {
        const laid: MapLayer[] = [];
        // Each Layer keeps its Nodes where the one before had them.
        let near = levelIn(previous, name);
        for (const layer of layers) {
          near = yield* lay(layer.document, near);
          first ??= near;
          const { nodes, links } = near;
          const mapLayer = { ...(layer.name !== undefined && { name: layer.name }), nodes, links };
          remember(mapLayer, memoryOf(near));
          laid.push(mapLayer);
        }
        levels.push({ name, layers: laid });
      }
      map = { ...first!, levels };
      remember(map, memoryOf(first!));
    }
    const parseMs = parsed - started;
    const layoutMs = performance.now() - parsed;
    timings.set(map, { parseMs, layoutMs, statesSearched });
    return map;
  });

/** Turns Source text into a laid-out Map. Rejects with a `ParseError`. */
export const parse = (source: string, options: ParseOptions = {}): Promise<MarinerMap> =>
  Effect.runPromise(pipeline(source, options));

/** Rejects with the `ParseError` that `parse` would, without laying anything out. */
export const check = (source: string): Promise<void> =>
  Effect.runPromise(
    Effect.gen(function* () {
      if (!(yield* parseLevels(source))) yield* parseDocument(source);
    }),
  );
