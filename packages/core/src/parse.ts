import { Effect, Schema } from "effect";
import { EntityRegistry } from "./entities.ts";
import { layout } from "./layout.ts";
import type { InfraMap } from "./map.ts";
import { parseDocument } from "./parser.ts";
import { MapSchema } from "./schema.ts";
import type { Offset } from "./syntax.ts";

export interface ParseOptions {
  /**
   * The Map this text was edited from. Nodes it has stay where they were; leave
   * it out for a fresh layout.
   */
  readonly previous?: InfraMap;
}

/** The nudges each Map was made with, so the next layout doesn't apply them twice. */
const nudgesOf = new WeakMap<InfraMap, ReadonlyMap<string, Offset>>();

const pipeline = (source: string, { previous }: ParseOptions) =>
  Effect.gen(function* () {
    const document = yield* parseDocument(source);
    const registry = yield* EntityRegistry;
    const before = previous && { map: previous, nudges: nudgesOf.get(previous) ?? new Map<string, Offset>() };
    const laidOut = yield* Effect.promise(() => layout(document, registry, before));
    // A Map that fails its own schema is a bug in the library, not in the Source.
    const map: InfraMap = yield* Effect.orDie(Schema.decodeUnknownEffect(MapSchema)(laidOut));
    const nudged = document.nodes.flatMap(({ id, placement: { nudge } }) => (nudge ? [[id.text, nudge] as const] : []));
    nudgesOf.set(map, new Map(nudged));
    return map;
  });

/** Turns Source text into a laid-out Map. Rejects with a `ParseError`. */
export const parse = (source: string, options: ParseOptions = {}): Promise<InfraMap> =>
  Effect.runPromise(pipeline(source, options));
