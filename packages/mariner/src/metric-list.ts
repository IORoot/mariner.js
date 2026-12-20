/**
 * The metrics list for the selected Object or Link: each metric it has had, with
 * when it last arrived, a checkbox that shows or hides it, a button that removes
 * it and, for a percentage, where each of its colour bands starts. Shown only
 * while something with metrics is selected.
 */
import { type Band, type LiveMetric, UP } from "@mariner/core";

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
  box.dataset["mariner"] = "metrics";
  box.style.cssText =
    "position:absolute;z-index:2;left:8px;bottom:8px;display:none;max-width:260px;max-height:50%;overflow:auto;" +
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

  /** A metric's row, and what brings it up to date in place, so that a poll doesn't take a field away mid-typing. */
  const rowFor = (id: string, metric: LiveMetric) => {
    const { name, unit } = metric;
    let current = metric;
    const row = create("div", "margin-bottom:2px");
    const label = create("label", "cursor:pointer");
    const title = ` ${name}${unit === undefined ? "" : ` (${unit})`} `;
    const arrived = create("small", "opacity:0.7");
    let check: HTMLInputElement | undefined;
    // `up` is always drawn, as the dot, so there is nothing to toggle.
    if (name === UP) row.append(title.trimStart(), arrived);
    else {
      check = create("input");
      check.type = "checkbox";
      check.addEventListener("change", () => changes.toggle(id, name, check!.checked));
      label.append(check, title);
      row.append(
        label,
        arrived,
        button("×", `Remove ${name}`, () => changes.remove(id, name)),
      );
    }
    const inputs: HTMLInputElement[] = [];
    if (name !== UP && metric.bands) {
      const limits = create("div", "margin-left:20px");
      // The first band is where the values start, so it has no limit to move.
      metric.bands.slice(1).forEach((band, index) => {
        const swatch = create("span", `color:${band.colour};margin-right:2px`);
        swatch.textContent = "■";
        const input = create("input", "width:4em;font:inherit;margin-right:6px");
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
      if (metric.ownBands)
        limits.append(button("reset", `Reset ${name} thresholds`, () => changes.setThresholds(id, name, undefined)));
      row.append(limits);
    }
    const fill = (next: LiveMetric) => {
      current = next;
      if (check) check.checked = next.shown;
      arrived.textContent = `${new Date(next.at).toLocaleTimeString()}${next.stale ? " stale" : ""}`;
      inputs.forEach((input, index) => {
        if (input !== document.activeElement) input.value = String(next.bands![index + 1]!.from);
      });
    };
    return { row, fill };
  };

  let rows: ReturnType<typeof rowFor>[] = [];
  /** What the rows were made for: while it holds, they are only brought up to date. */
  let made = "";

  return {
    show(id, metrics) {
      box.style.display = id === undefined || metrics.length === 0 ? "none" : "block";
      const wanted = JSON.stringify([
        id,
        metrics.map(({ name, unit, bands, ownBands }) => [name, unit, bands?.length, ownBands]),
      ]);
      if (wanted !== made) {
        made = wanted;
        rows = id === undefined ? [] : metrics.map((metric) => rowFor(id, metric));
        box.replaceChildren(...rows.map(({ row }) => row));
      }
      rows.forEach(({ fill }, index) => fill(metrics[index]!));
    },
    dispose() {
      box.remove();
    },
  };
};
