/**
 * The side panel for the selected node's id, label, colours, icons, collapsed
 * state and a Platform's Top label checkbox, or the selected connection's
 * collapsible sections: label, line, arrow heads and traffic. It only asks for edits: what it shows comes from the Map, so a field
 * changes for good once the edited text has been parsed.
 */
import {
  type TopLabelKey,
  topLabelOn,
  type Edit,
  type ElementRef,
  HEAD_SHAPES,
  getEntityType,
  isWordsType,
  LINE_STYLES,
  linkLook,
  moveOffset,
  POSITIONS,
  resolveIcon,
  splitAlpha,
  type LabelLook,
  TEMPLATE_PRESETS,
  DEFAULT_TEMPLATE,
  type LookKey,
  type MarinerMap,
  type MapLink,
  type MapNode,
  DEFAULT_ARROW_SIZE,
  DEFAULT_THICKNESS,
  type Theme,
  TRAFFIC,
  type Traffic,
} from "@mariner/core";
import { librarySections } from "./sections.ts";
import { fontMenu } from "./system-fonts.ts";
import { createColourPicker } from "./colour-picker.ts";
import { openIconPicker, readSimpleIcon, simpleIconUrl } from "./icon-picker.ts";

/** Faces that take an icon whether or not the entity type has slots. */
const FACES = ["top", "front", "left", "right"];

export interface PropertiesPanel {
  /** Shows what is selected, or nothing. */
  show(map: MarinerMap, theme: Theme, selection: ElementRef | null): void;
  dispose(): void;
}

/** `request` throws to turn an edit down, and the panel says why. */
export const createPropertiesPanel = (element: HTMLElement, request: (edit: Edit) => void): PropertiesPanel => {
  const document = element.ownerDocument;
  const create = <K extends keyof HTMLElementTagNameMap>(
    tag: K,
    style = "",
    props: Partial<HTMLElementTagNameMap[K]> = {},
  ) => {
    const made = document.createElement(tag);
    Object.assign(made, props);
    made.style.cssText = style;
    return made;
  };

  const panel = create(
    "aside",
    "position:absolute;z-index:2;top:44px;right:8px;width:220px;max-height:calc(100% - 92px - var(--mariner-levels-height, 0px));overflow:auto;" +
      "box-sizing:border-box;display:none;padding:8px;font:12px/16px monospace;text-align:left",
  );
  panel.setAttribute("aria-label", "Properties");
  panel.dataset.mariner = "properties";
  element.append(panel);
  /** What the fields were last filled in from. */
  let filled: string | undefined;
  let picking: HTMLDialogElement | undefined;

  const fill = (
    node: MapNode | undefined,
    link: MapLink | undefined,
    container: boolean,
    /** Whether the diagram has top labels, before a Platform's own say. */
    header: MarinerMap["header"],
    theme: Theme,
  ) => {
    const { text, textBackground } = theme;
    Object.assign(panel.style, { color: text, background: textBackground, border: `2px solid ${text}` });
    // A section by its title, as its first field may be in a picker of its own; a picker by its field.
    const open = [...panel.querySelectorAll<HTMLDetailsElement>("details[open]")].map((details) =>
      details.dataset.title
        ? `[data-title="${details.dataset.title}"]`
        : `[name="${details.querySelector<HTMLInputElement>("[name]")!.name}"]`,
    );
    const reopen = () => {
      for (const found of open) panel.querySelector(found)?.closest("details")?.setAttribute("open", "");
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
      const made = create("input", `${control};width:100%;min-width:0`, {
        name,
        value,
        placeholder,
        spellcheck: false,
      });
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
      const made = button(
        label,
        `display:block;width:100%;margin-top:8px;padding:4px 8px;opacity:${enabled ? 1 : 0.5}`,
        onClick,
      );
      made.disabled = !enabled;
      made.dataset.mariner = "action";
      return made;
    };
    const field = (title: string, ...controls: HTMLElement[]) => {
      const made = create("label", "display:block;margin-top:8px");
      made.append(title, ...controls);
      return made;
    };
    const checkbox = (title: string, name: string, checked: boolean, edit: (checked: boolean) => Edit) => {
      const box = create("input", "margin:0 6px 0 0;vertical-align:middle", { type: "checkbox", name, checked });
      box.addEventListener("change", () => {
        if (!attempt(edit(box.checked))) box.checked = checked;
      });
      const made = create("label", "display:block;margin-top:8px");
      made.append(box, title);
      return made;
    };

    /** Back to how the renderer draws it; greyed out when nothing says otherwise. */
    const resetStyle = (changed: boolean, edit: Edit) => action("Reset style", () => void attempt(edit), changed);

    /** A label may run to several lines, in Markdown or HTML. */
    const lines = (name: string, value: string, onChange: (value: string) => void) => {
      const made = create("textarea", `${control};width:100%;min-width:0;resize:vertical`, {
        name,
        value,
        rows: 2,
        spellcheck: false,
      });
      made.placeholder = "Markdown or HTML";
      made.addEventListener("change", () => onChange(made.value));
      return made;
    };
    /** A collapsible group of fields, closed until opened, as `Label style` is. */
    const section = (title: string, ...rows: HTMLElement[]) => {
      const group = create("details", "display:block;margin-top:8px");
      group.dataset.mariner = "group";
      group.dataset.title = title;
      const heading = create("summary", "cursor:pointer", { textContent: title });
      group.append(heading, ...rows);
      return group;
    };
    const lookRows = (
      kind: "node" | "link",
      id: string,
      look: LabelLook = {},
      /** Whose it is, if it lies flat: flat text's always does, and a flat shape's unless its style says otherwise. */
      of?: "flat text" | "flat shape",
    ): HTMLElement[] => {
      const inForce = (style: LabelLook["style"] = "on-shape") =>
        style === "on-shape" && of !== "flat shape" ? "standard" : style;
      // Shows the style in force. The Header's own choice is no setting of this one's, so choosing it clears the look.
      const shared = inForce(header?.look?.style);
      const styled = inForce(look.style ?? header?.look?.style);
      const flat = of === "flat text" || styled === "on-shape";
      const set = (key: LookKey | undefined, value: string) =>
        void attempt({ type: "look", kind, id, ...(key && { key }), value });
      const written = (key: LookKey) => String(look[key] ?? "");
      const text = (key: LookKey, placeholder: string) =>
        input(`look.${key}`, written(key), (value) => set(key, value.trim()), placeholder);
      const family = create("select", `${control};width:100%`, { name: "look.font" });
      fontMenu(family, look, "the style's own", (font) => set("font", font));
      const colour = (key: "color" | "background", label: string) =>
        createColourPicker(document, {
          label,
          name: `look.${key}`,
          value: written(key),
          swatches: Object.entries(theme.palette),
          clearable: true,
          alpha: true,
          ...(!flat && { fallback: key === "color" ? theme.text : theme.textBackground }),
          onPick: (value) => set(key, value),
        });
      const position = create("select", `${control};width:100%`, { name: "look.position" });
      position.append(
        create("option", "", { value: "", textContent: "automatic" }),
        ...POSITIONS.map((value) => create("option", "", { value, textContent: value })),
      );
      position.value = written("position");
      position.addEventListener("change", () => set("position", position.value));
      const style = create("select", `${control};width:100%`, { name: "look.style" });
      style.append(
        ...(of === "flat shape" ? [create("option", "", { value: "on-shape", textContent: "on shape" })] : []),
        create("option", "", { value: "standard", textContent: "standard" }),
        create("option", "", { value: "callout", textContent: "callout" }),
      );
      style.value = styled;
      style.addEventListener("change", () => set("style", style.value === shared ? "" : style.value));
      const shift = (axis: "x" | "y") =>
        input(
          `look.offset.${axis}`,
          String(look.offset?.[axis === "x" ? 0 : 1] || ""),
          (typed) => set("offset", moveOffset(look, axis, typed)),
          "px",
        );

      return [
        field("Link", text("href", "https://…")),
        field("Opens diagram", text("opens", "its name")),
        ...(of === "flat text" ? [] : [field("Style", style)]),
        // Where a floating label goes means nothing to words that lie on something.
        ...(flat
          ? []
          : [
              field("Position", position),
              ...(styled === "callout" ? [field("Line length", text("lineLength", "px"))] : []),
              field("Offset right", shift("x")),
              field("Offset down", shift("y")),
            ]),
        field("Font", family),
        field("Font size", text("size", "px")),
        field("Padding", text("padding", "4 or 4,8 or 8,3,6,1")),
        colour("color", "Text"),
        colour("background", "Background"),
        action("Reset label style", () => set(undefined, ""), Object.keys(look).length > 0),
      ];
    };
    /** How an Object's or Link's live values are laid out: its own template, and ready-made ones to start from. */
    const liveSection = (kind: "node" | "link", id: string, look: LabelLook = {}) => {
      const set = (value: string) => void attempt({ type: "look", kind, id, key: "template", value });
      const templated = lines("look.template", look.template ?? "", set);
      templated.placeholder = header?.look?.template ?? DEFAULT_TEMPLATE;
      const presets = create("div", "display:flex;flex-wrap:wrap;gap:4px;margin-top:4px");
      for (const { name, template } of TEMPLATE_PRESETS) {
        const pill = create(
          "button",
          "cursor:pointer;border:1px solid currentColor;border-radius:999px;padding:0 8px;font-size:11px;line-height:18px",
          { type: "button", textContent: name },
        );
        pill.dataset.mariner = "preset";
        pill.addEventListener("click", () => set(template));
        presets.append(pill);
      }
      return section("Live data label", field("Live data template", templated), presets);
    };
    if (link) {
      const { id } = link;
      const shown = linkLook(link);
      /** A select that writes its own property and no other. */
      const choose = <T extends string>(name: "line" | "startHead" | "endHead", values: readonly T[], current: T) => {
        const made = create("select", `${control};width:100%`, { name });
        made.append(...values.map((value) => create("option", "", { value, textContent: value })));
        made.value = current;
        made.addEventListener("change", () => void attempt({ type: "restyle", id, [name]: made.value }));
        return made;
      };
      /** A number of units, written to its own property. Blank puts the default back. */
      const units = (
        name: "arrowSize" | "startHeadSize" | "endHeadSize" | "thickness" | "trafficWidth",
        current: number | undefined,
        fallback: number | string,
      ) => {
        const made = create("input", `${control};width:100%;min-width:0`, {
          name,
          value: current === undefined ? "" : String(current),
          placeholder: typeof fallback === "number" ? `${fallback} units` : fallback,
          inputMode: "decimal",
          spellcheck: false,
        });
        made.addEventListener("change", () => {
          const typed = made.value.trim();
          void attempt({ type: "restyle", id, [name]: typed === "" ? "" : Number(typed) });
        });
        return made;
      };
      /** A head's own colour; cleared, it takes the line's. */
      const headColour = (label: string, name: "startHeadColor" | "endHeadColor") =>
        createColourPicker(document, {
          label,
          name,
          value: link[name] ?? "",
          swatches: Object.entries(theme.palette),
          clearable: true,
          fallback: theme.palette[link.color ?? theme.roles.link!] ?? link.color ?? theme.palette[theme.roles.link!],
          onPick: (colour) => void attempt({ type: "restyle", id, [name]: colour }),
        });
      /** The connection's own colour. */
      const linkColour = (name: string) =>
        createColourPicker(document, {
          label: "Colour",
          name,
          value: link.color ?? "",
          swatches: Object.entries(theme.palette),
          clearable: true,
          alpha: true,
          fallback: theme.palette[theme.roles.link!],
          onPick: (color) => void attempt({ type: "restyle", id, color }),
        });
      const moving = create("select", `${control};width:100%`, { name: "traffic" });
      moving.append(
        create("option", "", { value: "", textContent: "the style's own" }),
        ...TRAFFIC.map((value) => create("option", "", { value, textContent: value })),
      );
      moving.value = link.traffic ?? "";
      moving.addEventListener(
        "change",
        () => void attempt({ type: "restyle", id, traffic: moving.value as Traffic | "" }),
      );
      const movingColour = createColourPicker(document, {
        label: "Traffic colour",
        name: "trafficColor",
        value: link.trafficStyle?.color ?? "",
        swatches: Object.entries(theme.palette),
        clearable: true,
        onPick: (trafficColor) => void attempt({ type: "restyle", id, trafficColor }),
      });
      const movingOpacity = create("input", "width:100%", {
        type: "range",
        name: "trafficOpacity",
        min: "0",
        max: "100",
      });
      movingOpacity.value = String(
        Math.round((link.trafficStyle?.opacity ?? splitAlpha(link.trafficStyle?.color ?? link.color ?? "")[1]) * 100),
      );
      movingOpacity.addEventListener(
        "change",
        () => void attempt({ type: "restyle", id, trafficOpacity: Number(movingOpacity.value) / 100 }),
      );
      const borderColour = createColourPicker(document, {
        label: "Border colour",
        name: "outlineColor",
        value: link.outlineStyle?.color ?? "",
        swatches: Object.entries(theme.palette),
        clearable: true,
        alpha: true,
        fallback: theme.outline,
        onPick: (outlineColor) => void attempt({ type: "restyle", id, outlineColor }),
      });
      const borderOpacity = create("input", "width:100%", {
        type: "range",
        name: "outlineOpacity",
        min: "0",
        max: "100",
      });
      borderOpacity.value = String(
        Math.round((link.outlineStyle?.opacity ?? splitAlpha(link.outlineStyle?.color ?? "")[1]) * 100),
      );
      borderOpacity.addEventListener(
        "change",
        () => void attempt({ type: "restyle", id, outlineOpacity: Number(borderOpacity.value) / 100 }),
      );
      const rows: HTMLElement[] = [
        section(
          "Label",
          field(
            "Text",
            lines("label", link.label ?? "", (label) => void attempt({ type: "restyle", id, label })),
          ),
          ...lookRows("link", id, link.look),
        ),
        liveSection("link", id, link.look),
        section(
          "Line",
          field("Type", choose("line", LINE_STYLES, shown.line)),
          field("Thickness (units)", units("thickness", shown.thickness, DEFAULT_THICKNESS)),
          linkColour("color"),
          borderColour,
          field("Border opacity", borderOpacity),
        ),
        section(
          "Arrow heads",
          field("Start shape", choose("startHead", HEAD_SHAPES, shown.startHead)),
          field("Start size (units)", units("startHeadSize", link.startHeadSize, shown.arrowSize)),
          headColour("Start colour", "startHeadColor"),
          field("End shape", choose("endHead", HEAD_SHAPES, shown.endHead)),
          field("End size (units)", units("endHeadSize", link.endHeadSize, shown.arrowSize)),
          headColour("End colour", "endHeadColor"),
          field("Size, both ends (units)", units("arrowSize", shown.arrowSize, DEFAULT_ARROW_SIZE)),
        ),
        section(
          "Traffic",
          field("Type", moving),
          field("Thickness (units)", units("trafficWidth", link.trafficWidth, "Pattern default")),
          movingColour,
          field("Opacity", movingOpacity),
        ),
        resetStyle(
          Boolean(
            link.color ||
              link.traffic ||
              link.trafficStyle ||
              link.trafficWidth ||
              link.arrowheads ||
              link.arrowSize ||
              link.startHeadSize ||
              link.endHeadSize ||
              link.startHead ||
              link.endHead ||
              link.startHeadColor ||
              link.endHeadColor ||
              link.line ||
              link.thickness ||
              link.outlineStyle,
          ),
          {
            type: "restyle",
            id,
            color: "",
            traffic: "",
            trafficColor: "",
            trafficOpacity: "",
            outlineColor: "",
            outlineOpacity: "",
            trafficWidth: "",
            arrowheads: "",
            arrowSize: "",
            startHeadSize: "",
            endHeadSize: "",
            startHead: "",
            endHead: "",
            startHeadColor: "",
            endHeadColor: "",
            line: "",
            thickness: "",
          },
        ),
      ];
      if (link.via) rows.push(action("Reset route", () => void attempt({ type: "reshape", id, via: [] })));
      panel.replaceChildren(...rows, problem);
      reopen();
      if (focused) panel.querySelector<HTMLElement>(`[name="${focused}"]`)?.focus();
      return;
    }

    const { id } = node!;
    const type = getEntityType(node!.type);
    const words = isWordsType(type);
    const onShape = !container && Boolean(type?.flat?.(node!.size).words);
    const topLabelBox = () => {
      const topLabelled = topLabelOn(header);
      // Nothing is written for what the diagram says already.
      return checkbox("Top label", "top-label", node!.topLabel ?? topLabelled, (on) => ({
        type: "top-label",
        id,
        ...(on !== topLabelled && { on }),
      }));
    };
    const entityType = create("select", `${control};width:100%`, { name: "entityType" });
    entityType.dataset.mariner = "entity-type";
    for (const section of librarySections()) {
      const names = section.types.filter((name) => Boolean(getEntityType(name)?.platform) === Boolean(type?.platform));
      if (!names.length) continue;
      const group = create("optgroup", "", { label: section.name });
      group.append(...names.map((name) => create("option", "", { value: name, textContent: name })));
      entityType.append(group);
    }
    entityType.value = node!.type;
    entityType.addEventListener("change", () => void attempt({ type: "entity-type", id, entity: entityType.value }));
    const rows: HTMLElement[] = [
      field("Type", entityType),
      field(
        "ID",
        input("id", id, (to) => void attempt({ type: "rename", id, to: to.trim() })),
      ),
      field(
        "Label",
        lines("label", node!.label ?? "", (label) => void attempt({ type: "label", id, label })),
      ),
      section(
        "Label style",
        ...(container || type?.platform ? [topLabelBox()] : []),
        ...lookRows("node", id, node!.look, words ? "flat text" : onShape ? "flat shape" : undefined),
      ),
      ...(words ? [] : [liveSection("node", id, node!.look)]),
    ];

    const body: HTMLElement[] = [];
    for (const role of type?.colourRoles ?? []) {
      body.push(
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
    const opacity = create("input", "width:100%", { type: "range", name: "opacity", min: "0", max: "100" });
    opacity.value = String(Math.round((node!.opacity ?? 1) * 100));
    opacity.addEventListener(
      "change",
      () => void attempt({ type: "opacity", id, opacity: Number(opacity.value) / 100 }),
    );
    body.push(
      field("Opacity", opacity),
      resetStyle(Object.keys(node!.colors ?? {}).length > 0 || node!.opacity !== undefined, {
        type: "reset-style",
        id,
      }),
    );

    const places = [...new Set([...(type?.iconSlots ?? []).map((slot) => slot.name), ...FACES])];
    const icons: HTMLElement[] = [];
    const iconRow = (name: string, source: string, on: string, index?: number) => {
      const select = create("select", `${control};flex:1;min-width:0`, { name: `${name}.on` });
      select.append(...places.map((place) => create("option", "", { value: place, textContent: place })));
      select.value = on;
      const from = input(name, source, () => write(), "name, path or URL");
      const write = () => {
        const value = from.value.trim();
        // A new row has nothing to add until it names an icon.
        if (index === undefined && !value) return;
        attempt({
          type: "icon",
          id,
          ...(index !== undefined && { index }),
          ...(value && { icon: { source: value, on: select.value } }),
        });
      };
      select.addEventListener("change", write);
      const use = (url: string) => {
        from.value = url;
        write();
      };
      const naming = create("div", "display:flex;gap:2px");
      naming.append(from);
      // Not offered where a page has turned off loading icons from URLs.
      if ("url" in resolveIcon(simpleIconUrl("simpleicons"))) {
        const browse = button("Pick…", "padding:0 6px", () => {
          picking = openIconPicker(
            element,
            { text, background: textBackground },
            use,
            readSimpleIcon(from.value.trim())?.colour,
          );
        });
        browse.setAttribute("aria-label", source ? `Pick a replacement for icon ${source}` : "Pick an icon");
        naming.append(browse);
      }
      const line = create("div", "display:flex;gap:2px;margin-top:2px");
      line.append(select);
      if (index !== undefined) {
        const remove = button("×", "padding:0 6px", () => void attempt({ type: "icon", id, index }));
        remove.setAttribute("aria-label", `Remove icon ${source}`);
        line.append(remove);
      }
      const row = create("div", "margin-top:4px");
      row.append(naming, line);
      // A Simple Icon already on the node can change colour where it is.
      const simple = index === undefined ? undefined : readSimpleIcon(source);
      if (simple) {
        row.append(
          createColourPicker(document, {
            label: "Icon colour",
            name: `${name}.colour`,
            value: simple.colour,
            swatches: [...new Set(["#ffffff", "#000000", ...Object.values(theme.palette)])].map(
              (hex) => [hex, hex] as const,
            ),
            clearable: true,
            onPick: (colour) => use(simpleIconUrl(simple.slug, colour)),
          }),
        );
      }
      icons.push(row);
    };
    node!.icons?.forEach(({ source, on }, index) => {
      iconRow(`icon.${index}`, source, on, index);
    });
    iconRow("icon.new", "", places[0]!);
    // Words have no faces to put one on.
    rows.push(section("Body style", ...body));
    if (!words) rows.push(section("Icons", ...icons));
    const settings: HTMLElement[] = [];
    if (node!.icons?.length)
      settings.push(
        checkbox(
          "Crisp icons",
          "crisp",
          node!.icons.some((icon) => icon.crisp),
          (set) => ({ type: "flag", id, flag: "crisp", set }),
        ),
      );
    if (container)
      settings.push(
        checkbox("Collapsed", "collapsed", Boolean(node!.collapsed), (set) => ({
          type: "flag",
          id,
          flag: "collapsed",
          set,
        })),
      );
    if (container || type?.platform) {
      const style = (key: TopLabelKey, value: string) => void attempt({ type: "top-label-style", id, key, value });
      const align = create("select", `${control};width:100%`, { name: "top-label-align" });
      align.append(
        create("option", "", { value: "", textContent: "as the diagram" }),
        ...["left", "center", "right"].map((value) => create("option", "", { value, textContent: value })),
      );
      align.value = node!.topLabelAlign ?? "";
      align.addEventListener("change", () => style("top-label-align", align.value));
      /** A slider for one of its shape's settings; Reset leaves it to the diagram. */
      const slider = (name: string, key: TopLabelKey, own: number | undefined, otherwise: number) => {
        const range = create("input", "width:100%", { type: "range", name: key, min: "0", max: "4", step: "0.25" });
        range.value = String(own ?? otherwise);
        range.addEventListener("change", () => style(key, range.value));
        const reset = button("Reset", "padding:0 6px", () => style(key, ""));
        reset.setAttribute("aria-label", `Reset ${name.toLowerCase()}`);
        reset.disabled = own === undefined;
        const row = create("div", "display:flex;gap:6px;align-items:center");
        row.append(range, reset);
        return field(`${name}: ${own ?? "as the diagram"}`, row);
      };
      rows.push(
        section(
          "Platform shape",
          slider("Depth", "platform-depth", node!.platformDepth, header?.platformDepth ?? 1),
          slider("Corner radius", "platform-radius", node!.platformRadius, header?.platformRadius ?? 2),
        ),
      );
      rows.push(
        section(
          "Top label",
          field("Align", align),
          field(
            "Size (units)",
            input("top-label-size", String(node!.topLabelSize ?? ""), (value) => style("top-label-size", value.trim())),
          ),
          createColourPicker(document, {
            label: "Colour",
            name: "top-label-color",
            value: node!.topLabelColor ?? "",
            swatches: Object.entries(theme.palette),
            clearable: true,
            alpha: true,
            onPick: (value) => style("top-label-color", value),
          }),
        ),
      );
    }
    if (settings.length) rows.push(section("Settings", ...settings));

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
      const next = JSON.stringify([shown, container, map.header, theme]);
      if (next !== filled) fill(node, link, container, map.header, theme);
      filled = next;
    },
    dispose: () => {
      picking?.remove();
      panel.remove();
    },
  };
};
