/**
 * The side panel for the selected node's id, label, colours, icons and collapsed
 * state, or the selected line's type, label and colour. It only asks for edits: what it shows comes from the Map, so a field
 * changes for good once the edited text has been parsed.
 */
import { type Edit, type ElementRef, getEntityType, type InfraMap, type LinkOperator, type MapLink, type MapNode, type Theme, TRAFFIC, type Traffic } from "@infrastructuremap/core";
import { createColourPicker } from "./colour-picker.ts";

/** Faces that take an icon whether or not the entity type has slots. */
const FACES = ["top", "front", "left", "right"];

const LINK_TYPES: readonly (readonly [LinkOperator, string])[] = [
  ["-->", "one way"],
  ["<-->", "two way"],
  ["---", "no direction"],
  ["-.->", "dashed"],
  ["==>", "thick"],
];

const operatorOf = ({ style, arrows }: MapLink): LinkOperator =>
  style === "dashed" ? "-.->" : style === "thick" ? "==>" : arrows === "both" ? "<-->" : arrows === "none" ? "---" : "-->";

export interface PropertiesPanel {
  /** Shows what is selected, or nothing. */
  show(map: InfraMap, theme: Theme, selection: ElementRef | null): void;
  dispose(): void;
}

/** `request` throws to turn an edit down, and the panel says why. */
export const createPropertiesPanel = (element: HTMLElement, request: (edit: Edit) => void): PropertiesPanel => {
  const document = element.ownerDocument;
  const create = <K extends keyof HTMLElementTagNameMap>(tag: K, style = "", props: Partial<HTMLElementTagNameMap[K]> = {}) => {
    const made = document.createElement(tag);
    Object.assign(made, props);
    made.style.cssText = style;
    return made;
  };

  const panel = create(
    "aside",
    "position:absolute;z-index:2;top:44px;right:8px;width:220px;max-height:calc(100% - 92px);overflow:auto;" +
      "box-sizing:border-box;display:none;padding:8px;font:12px/16px monospace;text-align:left",
  );
  panel.setAttribute("aria-label", "Properties");
  panel.dataset["inframap"] = "properties";
  element.append(panel);
  /** What the fields were last filled in from. */
  let filled: string | undefined;

  const fill = (node: MapNode | undefined, link: MapLink | undefined, container: boolean, theme: Theme) => {
    const { text, textBackground } = theme;
    Object.assign(panel.style, { color: text, background: textBackground, border: `2px solid ${text}` });
    const open = [...panel.querySelectorAll<HTMLDetailsElement>("details[open]")].map((picker) => picker.querySelector("input")!.name);
    const reopen = () => {
      for (const name of open) panel.querySelector(`[name="${name}"]`)?.closest("details")?.setAttribute("open", "");
    };
    const focused = panel.contains(document.activeElement) ? document.activeElement?.getAttribute("name") : null;
    const problem = create("div", "margin-top:8px;font-weight:bold");
    problem.setAttribute("role", "alert");

    const attempt = (edit: Edit): boolean => {
      problem.textContent = "";
      try {
        request(edit);
        return true;
      } catch (error) {
        problem.textContent = error instanceof Error ? error.message : String(error);
        return false;
      }
    };

    const control = `font:inherit;color:${text};background:${textBackground};border:1px solid ${text};box-sizing:border-box`;
    const input = (name: string, value: string, onChange: (value: string) => void, placeholder = "") => {
      const made = create("input", `${control};width:100%;min-width:0`, { name, value, placeholder, spellcheck: false });
      made.addEventListener("change", () => onChange(made.value));
      return made;
    };
    const button = (label: string, style: string, onClick: () => void) => {
      const made = create("button", `${control};cursor:pointer;${style}`, { type: "button", textContent: label });
      made.addEventListener("click", onClick);
      return made;
    };
    /** A full-width button for something done to the whole selection; a host page restyles it by its hook. */
    const action = (label: string, onClick: () => void, enabled = true) => {
      const made = button(label, `display:block;width:100%;margin-top:8px;padding:4px 8px;opacity:${enabled ? 1 : 0.5}`, onClick);
      made.disabled = !enabled;
      made.dataset["inframap"] = "action";
      return made;
    };
    const field = (title: string, ...controls: HTMLElement[]) => {
      const made = create("label", "display:block;margin-top:8px");
      made.append(title, ...controls);
      return made;
    };
    const checkbox = (title: string, flag: "collapsed" | "crisp", checked: boolean) => {
      const box = create("input", "margin:0 6px 0 0;vertical-align:middle", { type: "checkbox", name: flag, checked });
      box.addEventListener("change", () => {
        if (!attempt({ type: "flag", id: node!.id, flag, set: box.checked })) box.checked = checked;
      });
      const made = create("label", "display:block;margin-top:8px");
      made.append(box, title);
      return made;
    };

    /** Back to how the renderer draws it; greyed out when nothing says otherwise. */
    const resetStyle = (changed: boolean, edit: Edit) => action("Reset style", () => void attempt(edit), changed);

    if (link) {
      const { id } = link;
      const type = create("select", `${control};width:100%`, { name: "operator" });
      type.append(...LINK_TYPES.map(([value, name]) => create("option", "", { value, textContent: `${value}  ${name}` })));
      type.value = operatorOf(link);
      type.addEventListener("change", () => void attempt({ type: "restyle", id, operator: type.value as LinkOperator }));
      const colour = createColourPicker(document, {
        label: "Colour",
        name: "color",
        value: link.color ?? "",
        swatches: Object.entries(theme.palette),
        clearable: true,
        onPick: (color) => void attempt({ type: "restyle", id, color }),
      });
      const moving = create("select", `${control};width:100%`, { name: "traffic" });
      moving.append(create("option", "", { value: "", textContent: "the style's own" }), ...TRAFFIC.map((value) => create("option", "", { value, textContent: value })));
      moving.value = link.traffic ?? "";
      moving.addEventListener("change", () => void attempt({ type: "restyle", id, traffic: moving.value as Traffic | "" }));
      const rows: HTMLElement[] = [
        create("strong", "", { textContent: "line" }),
        field("Type", type),
        field("Traffic", moving),
        field("Label", input("label", link.label ?? "", (label) => void attempt({ type: "restyle", id, label }))),
        colour,
        resetStyle(Boolean(link.color || link.traffic), { type: "restyle", id, color: "", traffic: "" }),
      ];
      if (link.via) rows.push(action("Reset route", () => void attempt({ type: "reshape", id, via: [] })));
      panel.replaceChildren(...rows, problem);
      reopen();
      if (focused) panel.querySelector<HTMLElement>(`[name="${focused}"]`)?.focus();
      return;
    }

    const { id } = node!;
    const type = getEntityType(node!.type);
    const rows: HTMLElement[] = [
      create("strong", "", { textContent: node!.type }),
      field("ID", input("id", id, (to) => void attempt({ type: "rename", id, to: to.trim() }))),
      field("Label", input("label", node!.label ?? "", (label) => void attempt({ type: "label", id, label }))),
    ];

    for (const role of type?.colourRoles ?? []) {
      rows.push(
        createColourPicker(document, {
          label: `Colour: ${role}`,
          name: `color.${role}`,
          value: node!.colors?.[role] ?? "",
          swatches: Object.entries(theme.palette),
          clearable: true,
          onPick: (color) => void attempt({ type: "color", id, role, color }),
        }),
      );
    }
    if (type?.colourRoles.length) {
      rows.push(resetStyle(Object.keys(node!.colors ?? {}).length > 0, { type: "color", id, color: "" }));
    }

    const places = [...new Set([...(type?.iconSlots ?? []).map((slot) => slot.name), ...FACES])];
    const icons = create("div", "margin-top:8px");
    icons.append("Icons");
    const iconRow = (name: string, source: string, on: string, index?: number) => {
      const select = create("select", `${control};flex:1;min-width:0`, { name: `${name}.on` });
      select.append(...places.map((place) => create("option", "", { value: place, textContent: place })));
      select.value = on;
      const from = input(name, source, () => write(), "name, path or URL");
      const write = () => {
        const value = from.value.trim();
        // A new row has nothing to add until it names an icon.
        if (index === undefined && !value) return;
        attempt({ type: "icon", id, ...(index !== undefined && { index }), ...(value && { icon: { source: value, on: select.value } }) });
      };
      select.addEventListener("change", write);
      const line = create("div", "display:flex;gap:2px;margin-top:2px");
      line.append(select);
      if (index !== undefined) {
        const remove = button("×", "padding:0 6px", () => void attempt({ type: "icon", id, index }));
        remove.setAttribute("aria-label", `Remove icon ${source}`);
        line.append(remove);
      }
      const row = create("div", "margin-top:4px");
      row.append(from, line);
      icons.append(row);
    };
    node!.icons?.forEach(({ source, on }, index) => iconRow(`icon.${index}`, source, on, index));
    iconRow("icon.new", "", places[0]!);
    rows.push(icons);
    if (node!.icons?.length) rows.push(checkbox("Crisp icons", "crisp", node!.icons.some((icon) => icon.crisp)));
    if (container) rows.push(checkbox("Collapsed", "collapsed", Boolean(node!.collapsed)));

    panel.replaceChildren(...rows, problem);
    reopen();
    if (focused) panel.querySelector<HTMLElement>(`[name="${focused}"]`)?.focus();
  };

  return {
    show(map, theme, selection) {
      const node = selection?.kind === "node" ? map.nodes.find((n) => n.id === selection.id) : undefined;
      const link = selection?.kind === "link" ? map.links.find((l) => l.id === selection.id) : undefined;
      panel.style.display = node || link ? "block" : "none";
      if (!node && !link) {
        filled = undefined;
        panel.replaceChildren();
        return;
      }
      const container = map.nodes.some((n) => n.parent !== undefined && n.parent === node?.id);
      // Refilled only when a field would change, so that typing isn't interrupted.
      let shown: unknown;
      if (node) {
        const { position, size, ...rest } = node;
        shown = rest;
      } else {
        const { path, ...rest } = link!;
        shown = rest;
      }
      const next = JSON.stringify([shown, container, theme]);
      if (next !== filled) fill(node, link, container, theme);
      filled = next;
    },
    dispose: () => panel.remove(),
  };
};
