import { Effect, Schema } from "effect";
import { EntityRegistry } from "./entities.ts";
import { layout } from "./layout.ts";
import type { InfraMap } from "./map.ts";
import { parseDocument } from "./parser.ts";
import { MapSchema } from "./schema.ts";

const pipeline = (source: string) =>
  Effect.gen(function* () {
    const document = yield* parseDocument(source);
    const registry = yield* EntityRegistry;
    const map = yield* Effect.promise(() => layout(document, registry));
    // A Map that fails its own schema is a bug in the library, not in the Source.
    return yield* Effect.orDie(Schema.decodeUnknownEffect(MapSchema)(map));
  });

/** Turns Source text into a laid-out Map. Rejects with a `ParseError`. */
export const parse = (source: string): Promise<InfraMap> => Effect.runPromise(pipeline(source));
