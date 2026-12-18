import { Effect, Schema } from "effect";
import { layout } from "./layout.ts";
import type { InfraMap } from "./map.ts";
import { parseDocument } from "./parser.ts";
import { MapSchema } from "./schema.ts";

/** How long the two steps of one `parse` took, in ms. */
export interface ParseTimings {
  readonly parseMs: number;
  readonly layoutMs: number;
}

// Beside the Map rather than in it: the Map is public JSON about the diagram only.
const timings = new WeakMap<InfraMap, ParseTimings>();

/** The timings of the `parse` call that made this Map object, if one did. */
export const parseTimings = (map: InfraMap): ParseTimings | undefined => timings.get(map);

const pipeline = (source: string) =>
  Effect.gen(function* () {
    const started = performance.now();
    const document = yield* parseDocument(source);
    const parsed = performance.now();
    const laidOut = yield* Effect.promise(() => layout(document));
    const parseMs = parsed - started;
    const layoutMs = performance.now() - parsed;
    // A Map that fails its own schema is a bug in the library, not in the Source.
    const map: InfraMap = yield* Effect.orDie(Schema.decodeUnknownEffect(MapSchema)(laidOut));
    timings.set(map, { parseMs, layoutMs });
    return map;
  });

/** Turns Source text into a laid-out Map. Rejects with a `ParseError`. */
export const parse = (source: string): Promise<InfraMap> => Effect.runPromise(pipeline(source));
