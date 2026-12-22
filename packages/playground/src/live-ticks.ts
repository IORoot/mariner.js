/**
 * Which metrics are ticked, kept in the browser by id and metric name, so that they come back
 * ticked after a reload. Nothing of it is in the Source.
 */
import type { View } from "mariner-js";

export const TICKS_KEY = "mariner:shown-metrics";

/** `up` is always drawn, so there is no tick to keep. */
const UP = "up";

type Ticks = Record<string, string[]>;

export const rememberTicks = (
  view: Pick<View, "on" | "metrics" | "setMetricShown">,
  ids: () => readonly string[],
  storage: Pick<Storage, "getItem" | "setItem">,
) => {
  /** Read each time, so that another tab's ticks aren't written over with what this one loaded. */
  const stored = (): Ticks => {
    try {
      return JSON.parse(storage.getItem(TICKS_KEY) ?? "{}") as Ticks;
    } catch {
      return {};
    }
  };
  /** The metrics met since the page loaded, by id: each is ticked from storage once, and followed after that. */
  const seen = new Map<string, Set<string>>();
  let restoring = false;
  view.on("live", () => {
    // Ticking one says `live` again, before the others have been ticked.
    if (restoring) return;
    const ticks = stored();
    const restore: [string, string][] = [];
    for (const id of ids()) {
      const metrics = view.metrics(id).filter(({ name }) => name !== UP);
      const met = seen.get(id) ?? new Set<string>();
      const kept = new Set(ticks[id]);
      for (const { name, shown } of metrics) {
        if (!met.has(name)) {
          met.add(name);
          if (kept.has(name) && !shown) restore.push([id, name]);
          else if (shown) kept.add(name);
        } else if (shown) kept.add(name);
        else kept.delete(name);
      }
      // One that has gone was removed, which forgets its tick.
      for (const name of met) {
        if (metrics.some((metric) => metric.name === name)) continue;
        met.delete(name);
        kept.delete(name);
      }
      seen.set(id, met);
      if (kept.size > 0) ticks[id] = [...kept];
      else delete ticks[id];
    }
    storage.setItem(TICKS_KEY, JSON.stringify(ticks));
    restoring = true;
    for (const [id, name] of restore) view.setMetricShown(id, name, true);
    restoring = false;
  });
};
