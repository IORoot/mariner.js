/**
 * The live part of a view's state: the values that have arrived, which of them
 * are shown and in what colours, the list that controls that, and the timer that
 * turns them grey. It asks for a redraw when any of it changes, and tells the
 * host through `changed`, which `metrics` then answers.
 */
import {
  type Band,
  createLiveStore,
  type ElementRef,
  type LiveBatch,
  type LiveMetric,
  type LiveReply,
  type MarinerMap,
  splitBatch,
} from "@mariner/core";
import { createMetricList } from "./metric-list.ts";

export interface LiveViewOptions {
  /** Where the metric list goes. */
  readonly element: HTMLElement;
  /** The Map first drawn. */
  readonly map: MarinerMap;
  /** The host's override of the stale timeout, in milliseconds. */
  readonly staleAfter?: number | undefined;
  /** Draws `source` again, with the values on it. */
  readonly redraw: () => void;
  /** Called after values arrive, are removed, are shown or hidden, go stale or change colour. */
  readonly changed: () => void;
}

export interface LiveView {
  /** The Map as last drawn, without live values: it says what the Source says. */
  readonly source: MarinerMap;
  /** `map` with the values on it. Changes nothing, so a redraw that fails leaves no trace. */
  withValues(map: MarinerMap): MarinerMap;
  /** Call once `withValues(source)` is on screen. */
  drew(source: MarinerMap): void;
  /** Lists the metrics of what is selected. */
  showList(selection: ElementRef | null): void;
  metrics(id: string): readonly LiveMetric[];
  update(batch: LiveBatch): LiveReply;
  setShown(id: string, metric: string, shown: boolean): void;
  setThresholds(id: string, metric: string, bands?: readonly Band[]): void;
  remove(id: string, metric: string): LiveReply;
  dispose(): void;
}

export const createLiveView = ({ element, map, staleAfter, redraw, changed }: LiveViewOptions): LiveView => {
  const store = createLiveStore({ staleAfter });
  let source = map;
  /** Redraws when the next value goes stale, so a silent poller still turns things grey. */
  let timer: ReturnType<typeof setTimeout> | undefined;
  const refresh = () => {
    redraw();
    changed();
  };
  /** Every id on any Level and Layer, on screen or not. */
  const ids = () =>
    new Set(
      (source.levels?.flatMap((level) => level.layers) ?? [source]).flatMap(({ nodes, links }) =>
        [...nodes, ...links].map(({ id }) => id),
      ),
    );
  const setShown: LiveView["setShown"] = (id, metric, shown) => {
    store.setShown(id, metric, shown);
    refresh();
  };
  const setThresholds: LiveView["setThresholds"] = (id, metric, bands) => {
    store.setThresholds(id, metric, bands);
    refresh();
  };
  const remove: LiveView["remove"] = (id, metric) => {
    const { reply } = splitBatch(ids(), { [id]: {} });
    if (reply.rejected.length === 0) {
      store.remove(id, metric);
      refresh();
    }
    return reply;
  };
  const list = createMetricList(element, { toggle: setShown, remove, setThresholds });
  return {
    get source() {
      return source;
    },
    withValues: (next) => store.applyTo(next),
    drew(next) {
      source = next;
      clearTimeout(timer);
      const due = store.nextStale();
      if (due !== undefined) timer = setTimeout(refresh, Math.max(0, due - Date.now()));
    },
    showList(selection) {
      const id = selection?.id;
      list.show(id, id === undefined ? [] : store.metrics(id));
    },
    metrics: (id) => store.metrics(id),
    update(batch) {
      const { known, reply } = splitBatch(ids(), batch);
      store.apply(known);
      redraw();
      // A batch of unknown ids brings no values.
      if (Object.keys(known).length > 0) changed();
      return reply;
    },
    setShown,
    setThresholds,
    remove,
    dispose() {
      clearTimeout(timer);
      list.dispose();
    },
  };
};
