/**
 * A colour picker: a button showing the colour, which opens swatches, any
 * colour of the system's own picker, and the way back to the default. It styles
 * itself only enough to work; a host page restyles it by its `data-inframap` hooks.
 */
export interface ColourPickerOptions {
  readonly label: string;
  /** Names the custom colour's input, so that a host can find it again. */
  readonly name: string;
  /** A swatch's value or a hex colour; "" for none. */
  readonly value: string;
  /** Each a value to report and the colour it shows. */
  readonly swatches: readonly (readonly [value: string, hex: string])[];
  /** Offers "Default", which picks "". */
  readonly clearable?: boolean;
  onPick(value: string): void;
}

export const createColourPicker = (
  document: Document,
  { label, name, value, swatches, clearable = false, onPick }: ColourPickerOptions,
): HTMLElement => {
  const create = <K extends keyof HTMLElementTagNameMap>(tag: K, hook: string, css = "") => {
    const made = document.createElement(tag);
    made.dataset["inframap"] = hook;
    made.style.cssText = css;
    return made;
  };
  const hex = swatches.find(([swatch]) => swatch === value)?.[1] ?? (value.startsWith("#") ? value : "");

  const picker = create("details", "picker", "display:block;margin-top:8px");
  const summary = create("summary", "picker-button", "cursor:pointer;display:flex;align-items:center;gap:6px");
  const chip = create("span", "chip", "display:inline-block;width:14px;height:14px;border:1px solid;flex:none");
  chip.style.background = hex;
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
    made.setAttribute("aria-pressed", `${swatch === value}`);
    made.addEventListener("click", () => onPick(swatch));
    body.append(made);
  }
  const custom = create("input", "custom", "width:28px;height:18px;padding:0;cursor:pointer");
  custom.type = "color";
  custom.name = name;
  custom.title = "Any colour";
  custom.setAttribute("aria-label", `${label} custom`);
  if (/^#[\da-f]{6}$/i.test(hex)) custom.value = hex;
  custom.addEventListener("change", () => onPick(custom.value));
  body.append(custom);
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
