import { Effect, Schema } from "effect";
import { layout } from "./layout.ts";
import type { InfraMap } from "./map.ts";
import { parseDocument } from "./parser.ts";
import { MapSchema } from "./schema.ts";

const pipeline = (source: string) =>
  parseDocument(source).pipe(
    Effect.flatMap((document) => Effect.promise(() => layout(document))),
    // A Map that fails its own schema is a bug in the library, not in the Source.
    Effect.flatMap((map) => Effect.orDie(Schema.decodeUnknownEffect(MapSchema)(map))),
  );

/** Turns Source text into a laid-out Map. Rejects with a `ParseError`. */
export const parse = (source: string): Promise<InfraMap> => Effect.runPromise(pipeline(source));
