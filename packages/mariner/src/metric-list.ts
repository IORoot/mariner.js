/**
 * The metrics list for the selected Object: a checkbox for each metric it has
 * had, which shows or hides it. Shown only while an Object with metrics is selected.
 */
import type { LiveMetric } from "@mariner/core";

export interface MetricList {
  /** Lists `metrics` for the Object `id`, or hides the list when there is none. */
  show(id: string | undefined, metrics: readonly LiveMetric[]): void;
  dispose(): void;
}

export const createMetricList = (
  element: HTMLElement,
  toggle: (id: string, metric: string, shown: boolean) => void,
  remove: (id: string, metric: string) => void,
): MetricList => {
  const document = element.ownerDocument;
  const box = document.createElement("aside");
  box.setAttribute("aria-label", "Metrics");
  box.dataset["mariner"] = "metrics";
  box.style.cssText =
    "position:absolute;z-index:2;left:8px;bottom:8px;display:none;max-width:260px;max-height:50%;overflow:auto;" +
    "box-sizing:border-box;padding:8px;font:12px/16px monospace;text-align:left;" +
    "color:#fff1e8;background:#1d2b53;border:2px solid #fff1e8";
  element.append(box);
  return {
    show(id, metrics) {
      box.replaceChildren();
      box.style.display = id === undefined || metrics.length === 0 ? "none" : "block";
      if (id === undefined) return;
      for (const { name, unit, shown } of metrics) {
        const row = document.createElement("label");
        row.style.cssText = "display:block;cursor:pointer";
        const input = document.createElement("input");
        input.type = "checkbox";
        input.checked = shown;
        input.addEventListener("change", () => toggle(id, name, input.checked));
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = "×";
        button.setAttribute("aria-label", `Remove ${name}`);
        button.addEventListener("click", () => remove(id, name));
        row.append(input, ` ${name}${unit === undefined ? "" : ` (${unit})`} `, button);
        box.append(row);
      }
    },
    dispose() {
      box.remove();
    },
  };
};
