/**
 * A colour picker: a button showing the colour, which opens swatches, any
 * colour of the system's own picker, and the way back to the default. It styles
 * itself only enough to work; a host page restyles it by its `data-mariner` hooks.
 */
import { joinAlpha, splitAlpha } from "@mariner/core";

export interface ColourPickerOptions {
  readonly label: string;
  /** Names the custom colour's input, so that a host can find it again. */
  readonly name: string;
  /** A swatch's value or a hex colour; "" for none. */
  readonly value: string;
  /** Each a value to report and the colour it shows. */
  readonly swatches: readonly (readonly [value: string, hex: string])[];
  /** Offers opacity too, which is picked as a hex value's last two digits. */
  readonly alpha?: boolean;
  /** The colour shown when none is picked, so that its opacity can still be set. */
  readonly fallback?: string | undefined;
  /** Offers "Default", which picks "". */
  readonly clearable?: boolean;
  onPick(value: string): void;
}

export const createColourPicker = (
  document: Document,
  { label, name, value, swatches, clearable = false, alpha = false, fallback, onPick }: ColourPickerOptions,
): HTMLElement => {
  const create = <K extends keyof HTMLElementTagNameMap>(tag: K, hook: string, css = "") => {
    const made = document.createElement(tag);
    made.dataset["mariner"] = hook;
    made.style.cssText = css;
    return made;
  };
  /** A swatch's value or hex colour, without any opacity, and that opacity in percent. */
  const [chosen, solidity] = splitAlpha(value);
  const percent = Math.round(solidity * 100);
  const hexOf = (colour: string) =>
    swatches.find(([swatch]) => swatch === colour)?.[1] ?? (colour.startsWith("#") ? colour : "");
  const hex = hexOf(chosen);
  /** A colour at an opacity. A solid one is picked as it is, so that a name stays a name. */
  const at = (colour: string, opacity: number) =>
    opacity >= 100 ? colour : joinAlpha(hexOf(colour) || fallback || colour, opacity / 100);

  const picker = create("details", "picker", "display:block;margin-top:8px");
  const summary = create("summary", "picker-button", "cursor:pointer;display:flex;align-items:center;gap:6px");
  const chip = create("span", "chip", "display:inline-block;width:14px;height:14px;border:1px solid;flex:none");
  chip.style.background = chosen === value ? hex : value;
  const title = create("span", "picker-label", "flex:1");
  title.textContent = label;
  const shown = create("span", "picker-value", "opacity:0.6");
  shown.textContent = value || "default";
  summary.append(chip, title, shown);

  const body = create("div", "picker-body", "display:flex;flex-wrap:wrap;align-items:center;gap:2px;margin-top:2px");
  for (const [swatch, colour] of swatches) {
    const made = create("button", "swatch", "width:14px;height:14px;padding:0;cursor:pointer");
    made.type = "button";
    made.style.background = colour;
    made.title = swatch;
    made.setAttribute("aria-label", `${label} ${swatch}`);
    made.setAttribute("aria-pressed", `${swatch === chosen}`);
    made.addEventListener("click", () => onPick(at(swatch, percent)));
    body.append(made);
  }
  const custom = create("input", "custom", "width:28px;height:18px;padding:0;cursor:pointer");
  custom.type = "color";
  custom.name = name;
  custom.title = "Any colour";
  custom.setAttribute("aria-label", `${label} custom`);
  if (/^#[\da-f]{6}$/i.test(hex)) custom.value = hex;
  custom.addEventListener("change", () => onPick(at(custom.value, percent)));
  body.append(custom);
  if (alpha) {
    const row = create("label", "opacity", "display:flex;align-items:center;gap:6px;width:100%");
    const slider = create("input", "alpha", "flex:1;min-width:0");
    Object.assign(slider, { type: "range", name: `${name}.alpha`, min: "0", max: "100", value: String(percent) });
    slider.setAttribute("aria-label", `${label} opacity`);
    // The default itself is solid: fading it means writing its colour down.
    slider.addEventListener("change", () => {
      const colour = chosen || fallback || "";
      onPick(at(colour, Number(slider.value)));
    });
    row.append("Opacity", slider);
    body.append(row);
  }
  if (clearable && value) {
    const clear = create("button", "clear", "cursor:pointer");
    clear.type = "button";
    clear.textContent = "Default";
    clear.addEventListener("click", () => onPick(""));
    body.append(clear);
  }
  picker.append(summary, body);
  return picker;
};
