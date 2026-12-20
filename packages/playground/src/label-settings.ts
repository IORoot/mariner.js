/**
 * The Settings tab's controls for every label at once. They write the diagram's
 * header, so the look travels with the text; a label's own settings still win.
 */
import { createColourPicker, fontChoices, moveOffset, POSITIONS, type LabelLook, type SharedLookKey } from "mariner-js";
import { SWATCHES } from "./colour-themes.ts";

export interface LabelSettingsActions {
  /** An empty value removes the setting; no key removes them all. */
  set(key: SharedLookKey | undefined, value: string): void;
  /** Takes each label's own look away. */
  clearOwn(): void;
  /** The colour a label is drawn in now, so that its opacity alone can be set. */
  drawn(key: "color" | "background"): string | undefined;
}

export const createLabelSettings = (element: HTMLElement, { set, clearOwn, drawn }: LabelSettingsActions) => {
  let filled: string | undefined;
  /** The pickers left open, so that picking a colour doesn't close one. */
  const open = new Set<string>();

  const row = (title: string, control: HTMLElement) => {
    const made = document.createElement("label");
    made.className = "flex items-center justify-between gap-2 text-sm";
    made.append(title, control);
    return made;
  };
  const button = (text: string, onClick: () => void) => {
    const made = document.createElement("button");
    made.type = "button";
    made.className = "btn btn-sm btn-block";
    made.textContent = text;
    made.addEventListener("click", onClick);
    return made;
  };

  return {
    show(look: LabelLook = {}) {
      const next = JSON.stringify(look);
      if (next === filled) return;
      filled = next;

      const font = document.createElement("select");
      font.name = "labels.font";
      font.className = "select select-sm w-40";
      font.append(new Option("the renderer's own", ""), ...fontChoices(look).map((name) => new Option(name)));
      font.value = look.font ?? "";
      font.addEventListener("change", () => set("font", font.value));

      const number = (key: "size" | "padding") => {
        const made = document.createElement("input");
        Object.assign(made, {
          name: `labels.${key}`,
          value: String(look[key] ?? ""),
          placeholder: key === "size" ? "px" : "4 or 4,8 or 8,3,6,1",
        });
        if (key === "padding") made.title = "Top, right, bottom, left, as in CSS";
        made.className = "input input-sm w-40";
        made.addEventListener("change", () => set(key, made.value.trim()));
        return made;
      };

      const position = document.createElement("select");
      position.name = "labels.position";
      position.className = "select select-sm w-40";
      position.append(new Option("automatic", ""), ...POSITIONS.map((name) => new Option(name)));
      position.value = look.position ?? "";
      position.addEventListener("change", () => set("position", position.value));

      const shift = (axis: "x" | "y") => {
        const made = document.createElement("input");
        Object.assign(made, {
          name: `labels.offset.${axis}`,
          value: String(look.offset?.[axis === "x" ? 0 : 1] || ""),
          placeholder: "px",
        });
        made.className = "input input-sm w-40";
        made.addEventListener("change", () => set("offset", moveOffset(look, axis, made.value)));
        return made;
      };

      const colour = (key: "color" | "background", label: string) => {
        const picker = createColourPicker(document, {
          label,
          name: `labels.${key}`,
          value: look[key] ?? "",
          swatches: SWATCHES,
          clearable: true,
          alpha: true,
          fallback: drawn(key),
          onPick: (value) => set(key, value),
        }) as HTMLDetailsElement;
        picker.open = open.has(key);
        picker.addEventListener("toggle", () => void (picker.open ? open.add(key) : open.delete(key)));
        return picker;
      };

      element.replaceChildren(
        row("Font", font),
        row("Font size", number("size")),
        row("Padding", number("padding")),
        row("Position", position),
        row("Offset right", shift("x")),
        row("Offset down", shift("y")),
        colour("color", "Text"),
        colour("background", "Background"),
        button("Reset all labels", () => set(undefined, "")),
        button("Clear each label's own style", clearOwn),
      );
    },
  };
};
