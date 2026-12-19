/**
 * The live values: the latest value of each metric on each Object, kept in
 * memory and never as history. The Map carries them, so a renderer just draws them.
 */
import type { LiveValue, MarinerMap } from "./map.ts";
import { LiveBatchSchema } from "./schema.ts";
import { Schema } from "effect";

/** One update: for each Object's id, its metrics' new values by name. */
export type LiveBatch = Readonly<Record<string, Readonly<Record<string, LiveValue>>>>;

/** The reply to an update: each id it could not apply, with why. The rest were applied. */
export interface LiveReply {
  readonly rejected: readonly { readonly id: string; readonly reason: "unknown id" }[];
}

/** Whether untrusted input (e.g. a request body) is a batch. */
export const isLiveBatch = (input: unknown): input is LiveBatch => Schema.is(LiveBatchSchema)(input);

/** What an Object's body, accent and light turn to while its `up` value is false. */
export const DOWN_COLOUR = "#e03131";

export interface LiveStore {
  /** Replaces each metric it names. The metrics it doesn't name keep their values. */
  apply(batch: LiveBatch): void;
  /** `map` with the latest values on each Object that has any. `map` itself if none do. */
  applyTo(map: MarinerMap): MarinerMap;
}

export const createLiveStore = (): LiveStore => {
  const values = new Map<string, Readonly<Record<string, LiveValue>>>();
  return {
    apply(batch) {
      for (const [id, metrics] of Object.entries(batch)) values.set(id, { ...values.get(id), ...metrics });
    },
    applyTo(map) {
      if (values.size === 0) return map;
      return {
        ...map,
        nodes: map.nodes.map((node) => {
          const live = values.get(node.id);
          if (live === undefined) return node;
          // Derived from the Source's own colours each time, so an Object that comes back up gets them again.
          const down = live.up?.value === false;
          const colors = down ? { ...node.colors, body: DOWN_COLOUR, accent: DOWN_COLOUR, light: DOWN_COLOUR } : node.colors;
          return { ...node, live, ...(colors && { colors }) };
        }),
      };
    },
  };
};
