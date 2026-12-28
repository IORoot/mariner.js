/** The renderer picker, the animation, performance panel and connection drawing switches, the dimming toggle, dim reach and opacity, and the background. */
import { type Backdrop, type BackdropGrid, rendererNames, type RenderOptions } from "mariner-js";

const element = (id: string) => document.getElementById(id)!;

const picker = (id: string, names: string[], onPick: () => void) => {
  const select = element(id) as HTMLSelectElement;
  select.append(...names.map((name) => new Option(name)));
  select.addEventListener("change", onPick);
  return select;
};

/** Where the choice of showing the performance panel is kept between visits. */
const METER_KEY = "mariner.meter";
const HIDE_LABELS_KEY = "mariner.hide-labels";

/** Where the choice of press-drag-release for connections is kept between visits. */
const DRAG_DRAW_KEY = "mariner.pressDragRelease";

/** Where the choice of drawing connections on the background is kept between visits. Off unless saved on. */
const BACKGROUND_DRAW_KEY = "mariner.drawOnBackground";

/** Where the choice of dimming what a click doesn't light is kept between visits. On unless saved off. */
const DIMMING_KEY = "mariner.dimming";

/** Where the opacity of the dimmed items, as a percentage, is kept between visits. */
const DIM_OPACITY_KEY = "mariner.dimOpacity";

/** Where the dim reach, direct neighbours or the whole chain, is kept between visits. */
const DIM_REACH_KEY = "mariner.dimReach";

/** `P` types a letter here, so the diagram leaves the performance panel alone. */
const isTyping = (target: EventTarget | null) => {
  const at = target as HTMLElement | null;
  return !!at && (at.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(at.tagName));
};

export interface ToolbarOptions {
  /** A picker changed. */
  onPick(): void;
}

/** Where the background choice is kept between visits. */
const BACKGROUND_KEY = "mariner.background";

/** The background controls: whether a colour and a grid are drawn, read back from `BACKGROUND_KEY`. */
const backgroundControls = (onPick: () => void) => {
  const colour = element("bg-colour") as HTMLInputElement;
  const custom = element("bg-custom") as HTMLInputElement;
  const grid = element("bg-grid") as HTMLSelectElement;
  const size = element("bg-size") as HTMLInputElement;
  const unit = element("bg-unit") as HTMLSelectElement;
  const gridColour = element("bg-grid-colour") as HTMLInputElement;
  const texture = element("bg-texture") as HTMLSelectElement;
  const all = [colour, custom, texture, grid, size, unit, gridColour];

  const saved = (() => {
    try {
      return JSON.parse(localStorage.getItem(BACKGROUND_KEY) ?? "null") as Record<string, unknown> | null;
    } catch {
      return null;
    }
  })();
  if (saved) {
    custom.checked = saved.custom === true;
    if (typeof saved.colour === "string") colour.value = saved.colour;
    // Only the grids still offered: a setting saved for a removed one falls back to none.
    if (typeof saved.grid === "string" && ["none", "line", "dot", "cross", "triangle"].includes(saved.grid))
      grid.value = saved.grid;
    if (typeof saved.size === "number") size.value = String(saved.size);
    if (typeof saved.unit === "string") unit.value = saved.unit;
    if (typeof saved.gridColour === "string") gridColour.value = saved.gridColour;
    if (
      typeof saved.texture === "string" &&
      ["none", "grass", "fields", "sea", "sand", "forest", "snow", "tarmac"].includes(saved.texture)
    )
      texture.value = saved.texture;
  }

  for (const input of all) {
    input.addEventListener("change", () => {
      localStorage.setItem(
        BACKGROUND_KEY,
        JSON.stringify({
          custom: custom.checked,
          colour: colour.value,
          grid: grid.value,
          size: Number(size.value),
          unit: unit.value,
          gridColour: gridColour.value,
          texture: texture.value,
        }),
      );
      onPick();
    });
  }

  return (): Backdrop | undefined => {
    const spacing = Number(size.value);
    const grids =
      grid.value === "none" || !(spacing > 0)
        ? undefined
        : {
            kind: grid.value as BackdropGrid["kind"],
            size: spacing,
            unit: unit.value as "units" | "px",
            colour: gridColour.value,
          };
    const ground = texture.value === "none" ? undefined : (texture.value as NonNullable<Backdrop["texture"]>);
    if (!custom.checked && !grids && !ground) return undefined;
    return {
      ...(custom.checked && { colour: colour.value }),
      ...(grids && { grid: grids }),
      ...(ground && { texture: ground }),
    };
  };
};

export const createToolbar = ({ onPick }: ToolbarOptions) => {
  const renderer = picker("renderer", rendererNames(), onPick);
  const animate = element("animate") as HTMLInputElement;
  animate.addEventListener("change", onPick);
  const background = backgroundControls(onPick);
  /** Picks a renderer by name: empty for the one the text asks for. */
  const pick = (name: string) => {
    renderer.value = name;
    onPick();
  };
  const meter = element("meter") as HTMLInputElement;
  meter.checked = (localStorage.getItem(METER_KEY) ?? localStorage.getItem("inframap.meter")) === "on";
  const keepMeter = () => localStorage.setItem(METER_KEY, meter.checked ? "on" : "off");
  meter.addEventListener("change", () => {
    keepMeter();
    onPick();
  });
  // The diagram toggles its panel on `P` by itself: the switch and the settings have to keep up.
  document.addEventListener("keydown", (event) => {
    if (event.key.toLowerCase() !== "p" || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (isTyping(event.target)) return;
    meter.checked = !meter.checked;
    keepMeter();
    onPick();
  });
  const hideLabels = element("hide-labels") as HTMLInputElement;
  hideLabels.checked = localStorage.getItem(HIDE_LABELS_KEY) === "on";
  hideLabels.addEventListener("change", () => {
    localStorage.setItem(HIDE_LABELS_KEY, hideLabels.checked ? "on" : "off");
    onPick();
  });
  const drawOnBackground = element("draw-background") as HTMLInputElement;
  drawOnBackground.checked = localStorage.getItem(BACKGROUND_DRAW_KEY) === "on";
  const dragDraw = element("press-drag") as HTMLInputElement;
  dragDraw.checked = localStorage.getItem(DRAG_DRAW_KEY) === "on";
  const dragOptions = element("press-drag-options");
  const showDragOptions = () => {
    dragOptions.hidden = !drawOnBackground.checked;
  };
  showDragOptions();
  drawOnBackground.addEventListener("change", () => {
    localStorage.setItem(BACKGROUND_DRAW_KEY, drawOnBackground.checked ? "on" : "off");
    showDragOptions();
    onPick();
  });
  dragDraw.addEventListener("change", () => localStorage.setItem(DRAG_DRAW_KEY, dragDraw.checked ? "on" : "off"));
  const dimming = element("dimming") as HTMLInputElement;
  dimming.checked = localStorage.getItem(DIMMING_KEY) !== "off";
  dimming.addEventListener("change", () => {
    localStorage.setItem(DIMMING_KEY, dimming.checked ? "on" : "off");
    onPick();
  });
  const dimOpacity = element("dim-opacity") as HTMLInputElement;
  dimOpacity.value = localStorage.getItem(DIM_OPACITY_KEY) ?? "20";
  const dimOpacityValue = element("dim-opacity-value");
  const showDimOpacity = () => (dimOpacityValue.textContent = `${dimOpacity.value}%`);
  showDimOpacity();
  dimOpacity.addEventListener("input", showDimOpacity);
  dimOpacity.addEventListener("change", () => {
    localStorage.setItem(DIM_OPACITY_KEY, dimOpacity.value);
    onPick();
  });
  const dimReach = element("dim-reach") as HTMLSelectElement;
  dimReach.value = localStorage.getItem(DIM_REACH_KEY) === "chain" ? "chain" : "neighbours";
  dimReach.addEventListener("change", () => {
    localStorage.setItem(DIM_REACH_KEY, dimReach.value);
    onPick();
  });

  return {
    pick,
    /** The renderer picked, empty for the one the text asks for. */
    renderer: () => renderer.value,
    /** Puts a diagram's own choice back, which is not a pick: `onPick` isn't called. A name not listed shows none. */
    restore(name: string) {
      renderer.value = name;
      if (renderer.selectedIndex < 0) renderer.value = "";
    },
    /** Whether a press on empty ground draws a connection at all. */
    drawOnBackground: () => drawOnBackground.checked,
    /** Whether a connection is drawn by press, drag and release rather than two clicks. */
    dragToDraw: () => dragDraw.checked,
    /** What is picked, to override the text's header with. */
    settings: (): RenderOptions => {
      const chosen = background();
      return {
        ...(renderer.value && { renderer: renderer.value }),
        animate: animate.checked,
        meter: meter.checked,
        labels: !hideLabels.checked,
        dimming: dimming.checked,
        dimReach: dimReach.value as NonNullable<RenderOptions["dimReach"]>,
        dimOpacity: Number(dimOpacity.value) / 100,
        ...(chosen && { background: chosen }),
      };
    },
  };
};
