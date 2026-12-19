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

/** The metric that drives an Object's dot. It is always drawn, so it is never listed. */
const DOT = "up";

/** A metric an Object has had, as the list for it shows it. */
export interface LiveMetric {
  readonly name: string;
  readonly unit?: string;
  readonly shown: boolean;
}

export interface LiveStore {
  /** Replaces each metric it names. The metrics it doesn't name keep their values. */
  apply(batch: LiveBatch): void;
  /** `map` with the shown values on each Object that has any. `map` itself if none are. */
  applyTo(map: MarinerMap): MarinerMap;
  /** An Object's metrics in the order they first arrived, each with whether it is shown. */
  metrics(id: string): readonly LiveMetric[];
  /** Shows or hides a metric the Object has had. Its value is kept either way. */
  setShown(id: string, metric: string, shown: boolean): void;
}

export const createLiveStore = (): LiveStore => {
  const values = new Map<string, Readonly<Record<string, LiveValue>>>();
  /** Which metrics are shown, by Object. A metric not in here is hidden, which is how a new one starts. */
  const shown = new Map<string, Set<string>>();
  const isShown = (id: string, metric: string) => metric === DOT || (shown.get(id)?.has(metric) ?? false);
  return {
    apply(batch) {
      for (const [id, metrics] of Object.entries(batch)) values.set(id, { ...values.get(id), ...metrics });
    },
    applyTo(map) {
      if (values.size === 0) return map;
      return {
        ...map,
        nodes: map.nodes.map((node) => {
          const all = values.get(node.id);
          if (all === undefined) return node;
          const live = Object.fromEntries(Object.entries(all).filter(([metric]) => isShown(node.id, metric)));
          if (Object.keys(live).length === 0) return node;
          // Derived from the Source's own colours each time, so an Object that comes back up gets them again.
          const down = live[DOT]?.value === false;
          const colors = down ? { ...node.colors, body: DOWN_COLOUR, accent: DOWN_COLOUR, light: DOWN_COLOUR } : node.colors;
          return { ...node, live, ...(colors && { colors }) };
        }),
      };
    },
    metrics(id) {
      return Object.entries(values.get(id) ?? {})
        .filter(([metric]) => metric !== DOT)
        .map(([metric, { unit }]) => ({ name: metric, ...(unit !== undefined && { unit }), shown: isShown(id, metric) }));
    },
    setShown(id, metric, on) {
      if (!values.get(id)?.[metric] || metric === DOT) return;
      const set = shown.get(id) ?? new Set<string>();
      if (on) set.add(metric);
      else set.delete(metric);
      shown.set(id, set);
    },
  };
};
