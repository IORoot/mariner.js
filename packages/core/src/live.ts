/**
 * The live values: the latest value of each metric on each Object, kept in
 * memory and never as history. The Map carries them, so a renderer just draws them.
 * They go by id, so a Level or Layer that is not on screen keeps its own.
 */
import type { LiveValue, MapBandwidth, MarinerMap } from "./map.ts";
import { keepTimings } from "./parse.ts";
import { LiveBatchSchema } from "./schema.ts";
import { Schema } from "effect";
import { BW_DOWN, BW_UP, DEFAULT_POLL_INTERVAL, UP } from "./protocol.ts";
import { templateMetrics } from "./live-template.ts";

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
export const splitBatch = (
  ids: ReadonlySet<string>,
  batch: LiveBatch,
): { readonly known: LiveBatch; readonly reply: LiveReply } => ({
  known: Object.fromEntries(Object.entries(batch).filter(([id]) => ids.has(id))),
  reply: {
    rejected: Object.keys(batch)
      .filter((id) => !ids.has(id))
      .map((id) => ({ id, reason: "unknown id" as const })),
  },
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

/** An `up` value's dot while it is true. */
export const UP_COLOUR = "#2f9e44";

/** What a value's text, or a Link's line, turns to once it is too old to trust. */
export const STALE_COLOUR = "#868e96";

/** The metrics that give a Link its bandwidth. */
const BANDWIDTH: readonly string[] = [BW_UP, BW_DOWN];

/** How long a value may be old before it is stale, by default. */
export const DEFAULT_STALE_AFTER = 2 * DEFAULT_POLL_INTERVAL;

export interface LiveOptions {
  /** Milliseconds after it arrives that a value goes stale, whatever the Map's Header says. */
  readonly staleAfter?: number | undefined;
  /** The clock, in milliseconds since the epoch. */
  readonly now?: () => number;
}

/** A metric an Object or Link has had, as the list for it shows it. `up` is one, though it is always drawn. */
export interface LiveMetric {
  readonly name: string;
  readonly value: LiveValue["value"];
  readonly unit?: string;
  /** The colour the diagram draws it in: `up`'s dot, a percentage's band, or grey once stale. Absent otherwise. */
  readonly colour?: string;
  readonly shown: boolean;
  /** Where a Live data template applies: whether it names this one, lists it with the ticked, or leaves it out. */
  readonly template?: "named" | "listed" | "omitted";
  /** When it last arrived, in milliseconds since the epoch. */
  readonly at: number;
  /** When its value or unit last changed, which a reading that repeats them leaves alone. */
  readonly changedAt: number;
  readonly stale: boolean;
  /** For a percentage: the colour bands it is drawn in, and whether they are its own rather than the defaults. */
  readonly bands?: readonly Band[];
  readonly ownBands?: boolean;
}

export interface LiveStore {
  /** Replaces each metric it names. The metrics it doesn't name keep their values. */
  apply(batch: LiveBatch): void;
  /**
   * `map` with the shown values on each Object and Link that has any, on every Level and Layer, the old ones marked stale.
   * Its Header's `stale-after` says what old is, unless the store was given its own. `map` itself
   * if nothing has arrived.
   */
  applyTo(map: MarinerMap): MarinerMap;
  /** When the next value will go stale, in milliseconds since the epoch; undefined if none will. */
  nextStale(): number | undefined;
  /** An Object's or Link's metrics in the order they first arrived. */
  metrics(id: string): readonly LiveMetric[];
  /** Shows or hides a metric an id has had. Its value is kept either way. */
  setShown(id: string, metric: string, shown: boolean): void;
  /** Sets the colour bands for one metric on an Object or Link, or with none, goes back to the defaults. This is view state. */
  setThresholds(id: string, metric: string, bands: readonly Band[] | undefined): void;
  /** Deletes one metric's value, its listing and its bands. Deleting one that isn't there does nothing. */
  remove(id: string, metric: string): void;
}

/** A value, when it arrived, and when it last changed. */
interface Held {
  readonly live: LiveValue;
  readonly at: number;
  readonly changedAt: number;
}

export const createLiveStore = ({ staleAfter: own, now = () => Date.now() }: LiveOptions = {}): LiveStore => {
  const values = new Map<string, Map<string, Held>>();
  /** The stale timeout of the Map last drawn. */
  let staleAfter = own ?? DEFAULT_STALE_AFTER;
  const isStale = ({ at }: Held) => now() - at > staleAfter;
  /** Which metrics are shown, by id. A metric not in here is hidden, which is how a new one starts. */
  const shown = new Map<string, Set<string>>();
  const isShown = (id: string, metric: string) => metric === UP || (shown.get(id)?.has(metric) ?? false);
  /** What the Live data template of each id that has one asks for, as of the last Map drawn. */
  const templates = new Map<string, ReturnType<typeof templateMetrics>>();
  /** Per-metric colour bands, by id, for the metrics that have their own. */
  const thresholds = new Map<string, Map<string, readonly Band[]>>();
  const isPercent = ({ unit, value }: LiveValue) => unit === "%" && typeof value === "number";
  /**
   * A value as it is drawn: grey if stale, else a percentage in its band's colour. Any other value
   * is never coloured, and any colour or staleness the batch sent is dropped.
   */
  const drawn = (id: string, metric: string, held: Held): LiveValue => {
    const { colour: _colour, stale: _stale, unticked: _unticked, ...live } = held.live;
    if (isStale(held)) return { ...live, stale: true, colour: STALE_COLOUR };
    if (!isPercent(live)) return live;
    const colour = bandFor(thresholds.get(id)?.get(metric) ?? DEFAULT_BANDS, live.value as number);
    return colour === undefined ? live : { ...live, colour };
  };
  /** A Link's bandwidth, from its percentages that are current. Shown or not, its line is drawn from them. */
  const bandwidthOf = (id: string): MapBandwidth | undefined => {
    const sent = BANDWIDTH.flatMap((metric) => {
      const held = values.get(id)?.get(metric);
      return typeof held?.live.value === "number" ? [{ metric, held, value: held.live.value }] : [];
    });
    if (sent.length === 0) return undefined;
    const fresh = sent.filter(({ held }) => !isStale(held));
    if (fresh.length === 0) return { stale: true, colour: STALE_COLOUR };
    const higher = fresh.reduce((top, one) => (one.value > top.value ? one : top));
    const colour = drawn(id, higher.metric, higher.held).colour;
    const [up, down] = BANDWIDTH.map((metric) => fresh.find((one) => one.metric === metric)?.value);
    return {
      ...(up !== undefined && { up }),
      ...(down !== undefined && { down }),
      ...(colour !== undefined && { colour }),
    };
  };
  /** The values to draw beside an id; undefined if none is shown. */
  const liveOf = (id: string): Record<string, LiveValue> | undefined => {
    // A Link's two percentages go by one toggle: either shows both.
    const both = BANDWIDTH.some((metric) => isShown(id, metric));
    const ticked = (metric: string) => isShown(id, metric) || (both && BANDWIDTH.includes(metric));
    const named = templates.get(id)?.named;
    const live = [...(values.get(id) ?? [])]
      .filter(([metric]) => ticked(metric) || named?.has(metric))
      .map(([metric, held]) => {
        const value = drawn(id, metric, held);
        return [metric, ticked(metric) ? value : { ...value, unticked: true }] as const;
      });
    return live.length > 0 ? Object.fromEntries(live) : undefined;
  };
  return {
    apply(batch) {
      for (const [id, metrics] of Object.entries(batch)) {
        const held = values.get(id) ?? new Map<string, Held>();
        for (const [metric, input] of Object.entries(metrics)) {
          const [live, before, at] = [typeof input === "object" ? input : { value: input }, held.get(metric), now()];
          const same = before?.live.value === live.value && before.live.unit === live.unit;
          held.set(metric, { live, at, changedAt: same ? before.changedAt : at });
        }
        values.set(id, held);
      }
    },
    applyTo(map) {
      const written = map.header?.staleAfter;
      staleAfter = own ?? (written === undefined ? DEFAULT_STALE_AFTER : 1000 * written);
      templates.clear();
      const everyLayer = [map, ...(map.levels ?? []).flatMap((level) => level.layers)];
      for (const { nodes, links } of everyLayer) {
        for (const { id, look } of [...nodes, ...links]) {
          const template = look?.template ?? map.header?.look?.template;
          if (template) templates.set(id, templateMetrics(template));
        }
      }
      if (values.size === 0) return map;
      const valued = <T extends Pick<MarinerMap, "nodes" | "links">>(drawing: T): T => ({
        ...drawing,
        links: drawing.links.map((link) => {
          const [bandwidth, live] = [bandwidthOf(link.id), liveOf(link.id)];
          return bandwidth || live ? { ...link, ...(bandwidth && { bandwidth }), ...(live && { live }) } : link;
        }),
        nodes: drawing.nodes.map((node) => {
          const live = liveOf(node.id);
          if (live === undefined) return node;
          // Stale means the state is unknown, so an Object that was down is not drawn red until it says so again.
          const stale = live[UP]?.stale === true;
          const down = live[UP]?.value === false && !stale;
          // Derived from the Source's own colours each time, so an Object that comes back up gets them again.
          const colors = down
            ? { ...node.colors, body: DOWN_COLOUR, accent: DOWN_COLOUR, light: DOWN_COLOUR }
            : node.colors;
          return { ...node, live, ...(colors && { colors }), ...(stale && { stale: true }) };
        }),
      });
      // Every Layer, so that one not on screen has its values when it is shown.
      const result = {
        ...valued(map),
        ...(map.levels && {
          levels: map.levels.map((level) => ({ ...level, layers: level.layers.map(valued) })),
        }),
      };
      keepTimings(map, result);
      return result;
    },
    nextStale() {
      let soonest: number | undefined;
      for (const metrics of values.values()) {
        for (const { at } of metrics.values()) {
          const due = at + staleAfter + 1;
          if (due > now() && (soonest === undefined || due < soonest)) soonest = due;
        }
      }
      return soonest;
    },
    metrics(id) {
      return [...(values.get(id) ?? [])].map(([metric, held]) => {
        const { live, at, changedAt } = held;
        const bands = thresholds.get(id)?.get(metric);
        // `up` is a dot rather than text, so its colour isn't on the drawn value.
        const dot = metric === UP && typeof live.value === "boolean" && !isStale(held);
        const colour = dot ? (live.value ? UP_COLOUR : DOWN_COLOUR) : drawn(id, metric, held).colour;
        return {
          name: metric,
          value: live.value,
          ...(live.unit !== undefined && { unit: live.unit }),
          ...(colour !== undefined && { colour }),
          shown: isShown(id, metric),
          ...(templates.has(id) &&
            metric !== UP && {
              template: templates.get(id)!.named.has(metric)
                ? ("named" as const)
                : templates.get(id)!.repeats && isShown(id, metric)
                  ? ("listed" as const)
                  : ("omitted" as const),
            }),
          at,
          changedAt,
          stale: isStale(held),
          ...(isPercent(live) && { bands: bands ?? DEFAULT_BANDS, ownBands: bands !== undefined }),
        };
      });
    },
    setThresholds(id, metric, bands) {
      const byMetric = thresholds.get(id) ?? new Map<string, readonly Band[]>();
      if (bands === undefined) byMetric.delete(metric);
      else
        byMetric.set(
          metric,
          [...bands].sort((a, b) => a.from - b.from),
        );
      thresholds.set(id, byMetric);
    },
    setShown(id, metric, on) {
      if (!values.get(id)?.has(metric) || metric === UP) return;
      const set = shown.get(id) ?? new Set<string>();
      if (on) set.add(metric);
      else set.delete(metric);
      shown.set(id, set);
    },
    remove(id, metric) {
      values.get(id)?.delete(metric);
      shown.get(id)?.delete(metric);
      thresholds.get(id)?.delete(metric);
    },
  };
};
