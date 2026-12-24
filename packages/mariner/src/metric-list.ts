/**
 * The metrics list for the selected Object or Link: each metric it has had, with
 * how long ago it was checked and updated, a checkbox that shows or hides it, a button that removes
 * it and, for a percentage, where each of its colour bands starts. Shown only
 * while something with metrics is selected.
 */
import { ago, type Band, type LiveMetric, UP } from "@mariner/core";

/** How often the ages are rewritten while the list is on show. */
const TICK_MS = 1000;

export interface MetricList {
  /** Lists `metrics` for the Object or Link `id`, or hides the list when there is none. */
  show(id: string | undefined, metrics: readonly LiveMetric[]): void;
  dispose(): void;
}

export interface MetricChanges {
  toggle(id: string, metric: string, shown: boolean): void;
  remove(id: string, metric: string): void;
  /** `bands` undefined goes back to the defaults. */
  setThresholds(id: string, metric: string, bands: readonly Band[] | undefined): void;
}

export const createMetricList = (element: HTMLElement, changes: MetricChanges): MetricList => {
  const document = element.ownerDocument;
  const box = document.createElement("aside");
  box.setAttribute("aria-label", "Metrics");
  box.dataset.mariner = "metrics";
  box.style.cssText =
    "position:absolute;z-index:2;right:8px;bottom:8px;display:none;width:260px;max-height:40%;overflow:auto;" +
    "box-sizing:border-box;padding:8px;font:12px/16px monospace;text-align:left;" +
    "color:#fff1e8;background:#1d2b53;border:2px solid #fff1e8";
  element.append(box);

  const create = <K extends keyof HTMLElementTagNameMap>(tag: K, style = "") => {
    const made = document.createElement(tag);
    made.style.cssText = style;
    return made;
  };
  const button = (text: string, label: string, onClick: () => void) => {
    const made = create("button", "cursor:pointer;margin-left:4px");
    made.type = "button";
    made.textContent = text;
    made.setAttribute("aria-label", label);
    made.addEventListener("click", onClick);
    return made;
  };

  /** A part of the list, named so that a host page can restyle it. */
  const part = <K extends keyof HTMLElementTagNameMap>(tag: K, hook: string, style = "") => {
    const made = create(tag, style);
    made.dataset.mariner = hook;
    return made;
  };

  /** A metric's row, and what brings it up to date in place, so that a poll doesn't take a field away mid-typing. */
  const rowFor = (id: string, metric: LiveMetric) => {
    const { name, unit } = metric;
    let current = metric;
    const row = part("div", "metric", "margin-bottom:4px");
    const head = part("div", "metric-head", "display:flex;align-items:center;gap:6px");
    const label = part("label", "metric-label", "display:flex;align-items:center;gap:6px;flex:1;min-width:0");
    const title = part("span", "metric-name", "overflow:hidden;text-overflow:ellipsis");
    title.textContent = name;
    const value = part("span", "metric-value", "white-space:nowrap");
    const arrived = part("small", "metric-time", "display:block;opacity:0.7");
    let check: HTMLInputElement | undefined;
    // `up` is always drawn, as the dot, so there is nothing to toggle.
    if (name !== UP) {
      check = part("input", "metric-toggle");
      check.type = "checkbox";
      check.addEventListener("change", () => changes.toggle(id, name, check!.checked));
      label.append(check);
      label.style.cursor = "pointer";
    }
    label.append(title);
    head.append(label, value);
    if (name !== UP) {
      const remove = button("×", `Remove ${name}`, () => changes.remove(id, name));
      remove.dataset.mariner = "metric-remove";
      head.append(remove);
    }
    row.append(head, arrived);
    const inputs: HTMLInputElement[] = [];
    if (name !== UP && metric.bands) {
      const limits = part("div", "metric-bands", "display:flex;flex-wrap:wrap;align-items:center;gap:4px");
      // The first band is where the values start, so it has no limit to move.
      metric.bands.slice(1).forEach((band, index) => {
        const swatch = part("span", "metric-band", `color:${band.colour}`);
        swatch.textContent = "■";
        const input = part("input", "metric-limit", "width:4em;font:inherit");
        input.type = "number";
        input.setAttribute("aria-label", `${name} band ${index + 1} from`);
        input.addEventListener("change", () => {
          const from = input.value.trim() === "" ? NaN : Number(input.value);
          if (!Number.isFinite(from)) return;
          changes.setThresholds(
            id,
            name,
            current.bands!.map((one, at) => (at === index + 1 ? { ...one, from } : one)),
          );
        });
        inputs.push(input);
        limits.append(swatch, input);
      });
      if (metric.ownBands) {
        const reset = button("reset", `Reset ${name} thresholds`, () => changes.setThresholds(id, name, undefined));
        reset.dataset.mariner = "metric-reset";
        limits.append(reset);
      }
      row.append(limits);
    }
    const fill = (next: LiveMetric) => {
      current = next;
      if (check) check.checked = next.shown;
      const word = typeof next.value === "boolean" ? (next.value ? "yes" : "no") : next.value;
      value.textContent = `${word}${unit === undefined ? "" : ` ${unit}`}`;
      value.style.color = next.colour ?? "";
      arrived.textContent = `checked ${ago(next.at)} · updated ${ago(next.changedAt)}${next.stale ? " · stale" : ""}`;
      inputs.forEach((input, index) => {
        if (input !== document.activeElement) input.value = String(next.bands![index + 1]!.from);
      });
    };
    return { row, fill };
  };

  let rows: ReturnType<typeof rowFor>[] = [];
  /** What the rows were made for: while it holds, they are only brought up to date. */
  let made = "";
  /** What the list last showed, to fill it again as the ages count on. */
  let last: [string | undefined, readonly LiveMetric[]] = [undefined, []];
  const tick = setInterval(() => {
    if (box.style.display !== "none")
      rows.forEach(({ fill }, index) => {
        fill(last[1][index]!);
      });
  }, TICK_MS);

  return {
    show(id, metrics) {
      last = [id, metrics];
      const visible = id !== undefined && metrics.length > 0;
      box.style.display = visible ? "block" : "none";
      // The properties panel is above the list, and gives up the room it takes.
      const properties = element.querySelector<HTMLElement>('[data-mariner="properties"]');
      if (properties) properties.style.maxHeight = visible ? "calc(60% - 52px)" : "calc(100% - 92px)";
      const wanted = JSON.stringify([
        id,
        metrics.map(({ name, unit, bands, ownBands }) => [name, unit, bands?.length, ownBands]),
      ]);
      if (wanted !== made) {
        made = wanted;
        rows = id === undefined ? [] : metrics.map((metric) => rowFor(id, metric));
        const heading = part("div", "metrics-title", "margin-bottom:4px;font-weight:bold");
        heading.textContent = id ?? "";
        box.replaceChildren(heading, ...rows.map(({ row }) => row));
      }
      rows.forEach(({ fill }, index) => {
        fill(metrics[index]!);
      });
    },
    dispose() {
      clearInterval(tick);
      box.remove();
    },
  };
};
