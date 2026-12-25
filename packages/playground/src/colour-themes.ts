/**
 * The colour themes of the Settings panel: named colours for an object's body,
 * accent and light, kept in the browser and painted onto the text on request.
 */
import { createColourPicker } from "mariner-js";

export interface ColourTheme {
  name: string;
  colors: Record<"body" | "accent" | "light", string>;
  /** From 0 to 1; a theme saved without one leaves objects' opacity alone. */
  opacity?: number;
}

const KEY = "mariner.colourThemes";
const ROLES = ["body", "accent", "light"] as const;

const STARTERS: ColourTheme[] = [
  { name: "Ocean", colors: { body: "#2563eb", accent: "#14b8a6", light: "#bae6fd" } },
  { name: "Sunset", colors: { body: "#ea580c", accent: "#be185d", light: "#fde047" } },
  { name: "Slate", colors: { body: "#475569", accent: "#94a3b8", light: "#f8fafc" } },
];

export const SWATCHES = [
  "#0f172a",
  "#475569",
  "#94a3b8",
  "#f8fafc",
  "#dc2626",
  "#ea580c",
  "#f59e0b",
  "#fde047",
  "#16a34a",
  "#14b8a6",
  "#0ea5e9",
  "#2563eb",
  "#7c3aed",
  "#c026d3",
  "#be185d",
  "#92400e",
].map((hex) => [hex, hex] as const);

const load = (): ColourTheme[] => {
  try {
    return (
      JSON.parse(localStorage.getItem(KEY) ?? localStorage.getItem("inframap.colourThemes") ?? "null") ??
      structuredClone(STARTERS)
    );
  } catch {
    return structuredClone(STARTERS);
  }
};

export type Scope = "selected" | "all";

export const createColourThemes = (
  list: HTMLElement,
  add: HTMLElement,
  apply: (theme: ColourTheme, scope: Scope) => void,
) => {
  const themes = load();
  const keep = () => localStorage.setItem(KEY, JSON.stringify(themes));
  /** The pickers left open, so that picking a colour doesn't close one. */
  const open = new Set<string>();

  const button = (text: string, title: string, style: string, onClick: () => void) => {
    const made = document.createElement("button");
    made.type = "button";
    made.className = `btn btn-xs ${style}`;
    made.textContent = text;
    made.title = title;
    made.addEventListener("click", onClick);
    return made;
  };

  const show = () => {
    list.replaceChildren(
      ...themes.map((theme, index) => {
        const card = document.createElement("li");
        card.className = "card card-border bg-base-100 gap-1 p-2";

        const name = document.createElement("input");
        name.className = "input input-sm min-w-0 flex-1 font-semibold";
        name.value = theme.name;
        name.setAttribute("aria-label", "Theme name");
        name.addEventListener("change", () => {
          theme.name = name.value;
          keep();
        });
        const remove = button("×", "Delete this theme", "btn-ghost btn-square", () => {
          themes.splice(index, 1);
          open.clear();
          keep();
          show();
        });
        remove.setAttribute("aria-label", `Delete ${theme.name}`);

        const pickers = ROLES.map((role) => {
          const key = `${index}.${role}`;
          const picker = createColourPicker(document, {
            label: role,
            name: `theme.${key}`,
            value: theme.colors[role],
            swatches: SWATCHES,
            onPick(value) {
              theme.colors[role] = value;
              keep();
              show();
            },
          }) as HTMLDetailsElement;
          // One open at a time, since each opens in the same place under the row.
          picker.name = "theme-colour";
          picker.title = role;
          picker.open = open.has(key);
          picker.addEventListener("toggle", () => void (picker.open ? open.add(key) : open.delete(key)));
          return picker;
        });

        const opacity = document.createElement("input");
        Object.assign(opacity, {
          type: "number",
          min: "0",
          max: "100",
          step: "5",
          value: String(Math.round((theme.opacity ?? 1) * 100)),
        });
        opacity.className = "input input-sm w-14 flex-none px-1 text-right";
        opacity.addEventListener("change", () => {
          const percent = Math.min(100, Math.max(0, Number(opacity.value) || 0));
          opacity.value = String(percent);
          theme.opacity = percent / 100;
          keep();
        });
        const solidity = document.createElement("label");
        solidity.className = "flex flex-none items-center text-xs";
        solidity.title = "Opacity";
        opacity.setAttribute("aria-label", "Opacity, percent");
        solidity.append(opacity, "%");

        const row = document.createElement("div");
        row.className = "theme-row";
        row.append(name, ...pickers, solidity, remove);

        const actions = document.createElement("div");
        actions.className = "mt-1 grid grid-cols-2 gap-1";
        actions.append(
          button("Apply to selected", "Colour the selected objects", "", () => apply(theme, "selected")),
          button("Apply to all", "Colour every object", "btn-primary", () => apply(theme, "all")),
        );
        card.append(row, actions);
        return card;
      }),
    );
  };

  add.addEventListener("click", () => {
    themes.push({ name: `Theme ${themes.length + 1}`, colors: { ...STARTERS[0]!.colors } });
    keep();
    show();
  });
  show();
};
