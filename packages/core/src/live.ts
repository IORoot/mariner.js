/**
 * The live values: the latest value of each metric on each Object, kept in
 * memory and never as history. The Map carries them, so a renderer just draws them.
 */
import type { LiveValue, MapBandwidth, MarinerMap } from "./map.ts";
import { LiveBatchSchema } from "./schema.ts";
import { Schema } from "effect";

/** A metric as an update sends it: with its unit, or as the plain value. */
export type LiveInput = LiveValue | LiveValue["value"];

/** One update: for each Object's or Link's id, its metrics' new values by name. */
export type LiveBatch = Readonly<Record<string, Readonly<Record<string, LiveInput>>>>;

/** The reply to an update: each id it could not apply, with why. The rest were applied. */
export interface LiveReply {
  readonly rejected: readonly { readonly id: string; readonly reason: "unknown id" }[];
}

/** Whether untrusted input (e.g. a request body) is a batch. */
export const isLiveBatch = (input: unknown): input is LiveBatch => Schema.is(LiveBatchSchema)(input);

/** A batch split into the part for `ids`, which can be applied, and the reply naming the rest. */
export const splitBatch = (ids: ReadonlySet<string>, batch: LiveBatch): { readonly known: LiveBatch; readonly reply: LiveReply } => ({
  known: Object.fromEntries(Object.entries(batch).filter(([id]) => ids.has(id))),
  reply: { rejected: Object.keys(batch).filter((id) => !ids.has(id)).map((id) => ({ id, reason: "unknown id" as const })) },
});

/** What an Object's body, accent and light turn to while its `up` value is false. */
export const DOWN_COLOUR = "#e03131";

/** A colour for a percentage from `from` up to the next band's `from`. */
export interface Band {
  readonly from: number;
  readonly colour: string;
}

/** The colour bands a percentage is drawn in by default: green, then amber from 70, then red from 90. */
export const DEFAULT_BANDS: readonly Band[] = [
  { from: 0, colour: "#2f9e44" },
  { from: 70, colour: "#f59f00" },
  { from: 90, colour: DOWN_COLOUR },
];

/** The colour of the band a value falls in, or undefined if no band covers it. `bands` are sorted by `from`. */
export const bandFor = (bands: readonly Band[], value: number): string | undefined =>
  bands.findLast((band) => value >= band.from)?.colour;

/** The metric that drives an Object's dot. It is always drawn, so it is never listed. */
const DOT = "up";

/** The metrics that give a Link its bandwidth: the percentage in use each way. */
const BANDWIDTH = ["bw-up", "bw-down"];

/** How often the poller sends values, by default; the stale timeout is twice this. */
export const DEFAULT_POLL_INTERVAL = 30_000;

/** How long an Object's `up` value may be old before the Object is stale, by default. */
export const DEFAULT_STALE_AFTER = 2 * DEFAULT_POLL_INTERVAL;

export interface LiveOptions {
  /** Milliseconds after its last `up` value that an Object goes stale. */
  readonly staleAfter?: number;
  /** The clock, in milliseconds since the epoch. */
  readonly now?: () => number;
}

/** A metric an Object has had, as the list for it shows it. */
export interface LiveMetric {
  readonly name: string;
  readonly unit?: string;
  readonly shown: boolean;
}

export interface LiveStore {
  /** Replaces each metric it names. The metrics it doesn't name keep their values. */
  apply(batch: LiveBatch): void;
  /** `map` with the shown values on each Object that has any, and `stale` on those whose `up` is old. `map` itself if none have any. */
  applyTo(map: MarinerMap): MarinerMap;
  /** When the next Object's `up` value will go stale, in milliseconds since the epoch; undefined if none will. */
  nextStale(): number | undefined;
  /** An Object's metrics in the order they first arrived, each with whether it is shown. */
  metrics(id: string): readonly LiveMetric[];
  /** Shows or hides a metric the Object has had. Its value is kept either way. */
  setShown(id: string, metric: string, shown: boolean): void;
  /** Sets the colour bands for one metric on an Object or Link, or with none, goes back to the defaults. This is view state. */
  setThresholds(id: string, metric: string, bands: readonly Band[] | undefined): void;
  /** Deletes one metric's value, its listing and its bands on an Object. Deleting one that isn't there does nothing. */
  remove(id: string, metric: string): void;
}

export const createLiveStore = ({ staleAfter = DEFAULT_STALE_AFTER, now = () => Date.now() }: LiveOptions = {}): LiveStore => {
  const values = new Map<string, Readonly<Record<string, LiveValue>>>();
  /** When each Object's `up` value last arrived. */
  const upAt = new Map<string, number>();
  const isStale = (id: string) => now() - (upAt.get(id) ?? now()) > staleAfter;
  /** Which metrics are shown, by Object. A metric not in here is hidden, which is how a new one starts. */
  const shown = new Map<string, Set<string>>();
  const isShown = (id: string, metric: string) => metric === DOT || (shown.get(id)?.has(metric) ?? false);
  /** Per-metric colour bands, by Object, for the metrics that have their own. */
  const thresholds = new Map<string, Map<string, readonly Band[]>>();
  /** A percentage gets its band's colour; any other value is never coloured, and any colour the batch sent is dropped. */
  const coloured = (id: string, metric: string, { colour: _sent, ...live }: LiveValue): LiveValue => {
    if (live.unit !== "%" || typeof live.value !== "number") return live;
    const bands = thresholds.get(id)?.get(metric) ?? DEFAULT_BANDS;
    const colour = bandFor(bands, live.value);
    return colour === undefined ? live : { ...live, colour };
  };
  /** A Link's bandwidth, from its percentages. Shown or not, its line is drawn from them. */
  const bandwidthOf = (id: string): MapBandwidth | undefined => {
    const all = values.get(id) ?? {};
    const sent = BANDWIDTH.filter((metric) => typeof all[metric]?.value === "number");
    if (sent.length === 0) return undefined;
    const numberOf = (metric: string) => (typeof all[metric]?.value === "number" ? all[metric].value : undefined);
    const higher = sent.reduce((top, metric) => (numberOf(metric)! > numberOf(top)! ? metric : top));
    const [up, down, colour] = [numberOf("bw-up"), numberOf("bw-down"), coloured(id, higher, all[higher]!).colour];
    return {
      ...(up !== undefined && { up }),
      ...(down !== undefined && { down }),
      ...(colour !== undefined && { colour }),
      shown: sent.some((metric) => isShown(id, metric)),
    };
  };
  return {
    apply(batch) {
      for (const [id, metrics] of Object.entries(batch)) {
        const sent = Object.entries(metrics).map(([metric, input]) => [metric, typeof input === "object" ? input : { value: input }]);
        values.set(id, { ...values.get(id), ...Object.fromEntries(sent) });
        if (DOT in metrics) upAt.set(id, now());
      }
    },
    applyTo(map) {
      if (values.size === 0) return map;
      return {
        ...map,
        links: map.links.map((link) => {
          const bandwidth = bandwidthOf(link.id);
          return bandwidth ? { ...link, bandwidth } : link;
        }),
        nodes: map.nodes.map((node) => {
          const all = values.get(node.id);
          if (all === undefined) return node;
          const live = Object.fromEntries(
            Object.entries(all)
              .filter(([metric]) => isShown(node.id, metric))
              .map(([metric, value]) => [metric, coloured(node.id, metric, value)]),
          );
          if (Object.keys(live).length === 0) return node;
          // Stale means the state is unknown, so an Object that was down is not drawn red until it says so again.
          const stale = live[DOT] !== undefined && isStale(node.id);
          const down = live[DOT]?.value === false && !stale;
          // Derived from the Source's own colours each time, so an Object that comes back up gets them again.
          const colors = down ? { ...node.colors, body: DOWN_COLOUR, accent: DOWN_COLOUR, light: DOWN_COLOUR } : node.colors;
          return { ...node, live, ...(colors && { colors }), ...(stale && { stale: true }) };
        }),
      };
    },
    nextStale() {
      let soonest: number | undefined;
      for (const at of upAt.values()) {
        const due = at + staleAfter + 1;
        if (due > now() && (soonest === undefined || due < soonest)) soonest = due;
      }
      return soonest;
    },
    metrics(id) {
      return Object.entries(values.get(id) ?? {})
        .filter(([metric]) => metric !== DOT)
        .map(([metric, { unit }]) => ({ name: metric, ...(unit !== undefined && { unit }), shown: isShown(id, metric) }));
    },
    setThresholds(id, metric, bands) {
      const byMetric = thresholds.get(id) ?? new Map<string, readonly Band[]>();
      if (bands === undefined) byMetric.delete(metric);
      else byMetric.set(metric, [...bands].sort((a, b) => a.from - b.from));
      thresholds.set(id, byMetric);
    },
    setShown(id, metric, on) {
      if (!values.get(id)?.[metric] || metric === DOT) return;
      const set = shown.get(id) ?? new Set<string>();
      if (on) set.add(metric);
      else set.delete(metric);
      shown.set(id, set);
    },
    remove(id, metric) {
      const { [metric]: _gone, ...rest } = values.get(id) ?? {};
      if (values.has(id)) values.set(id, rest);
      if (metric === DOT) upAt.delete(id);
      shown.get(id)?.delete(metric);
      thresholds.get(id)?.delete(metric);
    },
  };
};
