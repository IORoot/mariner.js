/** The public bundle. Plain TypeScript and Promises. */
import {
  createView,
  type Edit,
  type InfraMap,
  parse,
  registerEntities,
  type Renderer,
  type RendererEvents,
  type Theme,
  type View as CoreView,
} from "@infrastructuremap/core";
import { basicEntities } from "@infrastructuremap/entities-basic";
import { createIsoLowpolyRenderer, lowpolyModels, navy } from "@infrastructuremap/renderer-iso-lowpoly";
import { createStyleRenderer, styles } from "@infrastructuremap/renderer-iso-styles";
import { createIsoPixelRenderer, gameboy, pico8 } from "@infrastructuremap/renderer-iso-pixel";
import { createEditUi } from "./edit-ui.ts";
import { removeErrorBox, showErrorBox } from "./error-box.ts";
import { createPropertiesPanel, type PropertiesPanel } from "./properties-panel.ts";

export {
  DEFAULT_CAMERA,
  entityTypeNames,
  getEntityType,
  type Edit,
  EditError,
  editSource,
  type EntityPack,
  type EntityType,
  extendTheme,
  type InfraMap,
  type LinkOperator,
  type Location,
  type NodeMove,
  parse,
  ParseError,
  previousFor,
  sourceSpans,
  registerEntities,
  registerIcons,
  setIconUrlLoading,
  type Theme,
  UnknownEntityError,
} from "@infrastructuremap/core";
export { navy } from "@infrastructuremap/renderer-iso-lowpoly";
export { gameboy, pico8, type VoxelSkin, voxSkin } from "@infrastructuremap/renderer-iso-pixel";

export { run, type RunOptions } from "./run.ts";

registerEntities(basicEntities);
registerEntities(lowpolyModels);

/** A renderer without a performance meter, animation or labels can ignore these. */
type CreateRenderer = (options?: {
  readonly meter?: boolean;
  readonly animate?: boolean;
  readonly labels?: boolean;
}) => Renderer;

interface Registered {
  readonly create: CreateRenderer;
  /** By name; the first is the renderer's default. */
  readonly themes: Map<string, Theme>;
}

const byName = (themes: readonly Theme[]) => new Map(themes.map((theme) => [theme.name, theme]));

const pixelThemes = byName([pico8, gameboy]);

/** What draws a Source whose header names no renderer. */
const DEFAULT_RENDERER = "iso-lowpoly";

const renderers = new Map<string, Registered>([
  ["iso-pixel", { create: createIsoPixelRenderer, themes: pixelThemes }],
  ["iso-lowpoly", { create: createIsoLowpolyRenderer, themes: byName([navy]) }],
  ...styles.map((style): [string, Registered] => [
    style.name,
    { create: (options) => createStyleRenderer(style, options), themes: byName(style.themes) },
  ]),
]);

/**
 * Adds a renderer, which the Source's header can then name. `themes` are those
 * it offers, its default first; without any it shares iso-pixel's.
 */
export const registerRenderer = (name: string, create: CreateRenderer, themes?: readonly Theme[]): void =>
  void renderers.set(name, { create, themes: themes?.length ? byName(themes) : pixelThemes });
export const rendererNames = (): string[] => [...renderers.keys()];

/** Adds a theme to a renderer, which the Source's header can then name. */
export const registerTheme = (theme: Theme, renderer = DEFAULT_RENDERER): void => {
  const registered = renderers.get(renderer);
  if (!registered) throw new Error(`Unknown renderer "${renderer}"`);
  registered.themes.set(theme.name, theme);
};
/** The themes a renderer offers, its default first. */
export const themeNames = (renderer = DEFAULT_RENDERER): string[] => [...(renderers.get(renderer)?.themes.keys() ?? [])];

export interface RenderOptions {
  /** A registered renderer's name. Wins over the Source's header. */
  readonly renderer?: string;
  /**
   * A theme, or a registered theme's name. Wins over the Source's header. One
   * belonging to another renderer gives that renderer's default.
   */
  readonly theme?: Theme | string;
  /** Whether the performance meter starts shown (default false). `P` toggles it either way. */
  readonly meter?: boolean;
  /** Whether names are drawn over the diagram (default true), fixed when the view is made. */
  readonly labels?: boolean;
  /**
   * Whether decorative animation runs (default true). It never does when the
   * system asks for reduced motion, or while the diagram is out of sight.
   */
  readonly animate?: boolean;
  /**
   * Lets the user edit in the view (default false), fixed when the view is made:
   * nodes can be added, dragged, linked and deleted, and a selected one has a
   * properties panel. Listen for `edit`, apply it to the Source with
   * `editSource`, and `setMap` what that parses to, giving `parse`
   * `previousFor` as `previous`.
   */
  readonly editable?: boolean;
}

export interface ViewEvents extends RendererEvents {
  /**
   * Every change the user makes in an editable view, moves included. A listener
   * that throws, as `editSource` does for an id that is taken, has the message
   * shown in the properties panel if the change came from there.
   */
  edit: Edit;
}

export interface View extends Omit<CoreView, "setMap" | "setRenderer" | "on"> {
  /** Returns a function that removes the listener. */
  on<E extends keyof ViewEvents>(event: E, listener: (payload: ViewEvents[E]) => void): () => void;
  /**
   * `options` replace those the view was drawn with; camera and collapse state
   * stay. Throws, changing nothing, if there is no such renderer or theme.
   */
  setMap(map: InfraMap, options?: RenderOptions): void;
}

/** Throws if the setting, or the header, asks for a renderer there isn't. */
const rendererFor = ({ header }: InfraMap, { renderer: setting }: RenderOptions) => {
  const name = setting ?? header?.renderer ?? DEFAULT_RENDERER;
  const registered = renderers.get(name);
  if (!registered) throw new Error(`Unknown renderer "${name}"`);
  return { name, ...registered };
};

/**
 * The renderer's theme that was asked for. Another renderer's theme gives way to
 * this one's default; a name no renderer has throws. A theme object that was
 * never registered is used as it is.
 */
const themeFor = (map: InfraMap, settings: RenderOptions): Theme => {
  const { themes } = rendererFor(map, settings);
  const fallback = themes.values().next().value!;
  const wanted = settings.theme ?? map.header?.theme;
  if (wanted === undefined) return fallback;
  const others = [...renderers.values()].flatMap((registered) => [...registered.themes.values()]);
  if (typeof wanted !== "string") {
    return others.includes(wanted) && ![...themes.values()].includes(wanted) ? fallback : wanted;
  }
  const theme = themes.get(wanted) ?? (others.some(({ name }) => name === wanted) ? fallback : undefined);
  if (!theme) throw new Error(`Unknown theme "${wanted}"`);
  return theme;
};

/**
 * Draws Source into `element`, which needs a size. Never rejects: if the diagram
 * can't be drawn, `element` shows an error box and the result is `undefined`.
 * Use `parse` to get the error itself.
 */
export const render = async (
  source: string,
  element: HTMLElement,
  options: RenderOptions = {},
): Promise<View | undefined> => {
  let renderer: Renderer | undefined;
  try {
    const map = await parse(source);
    removeErrorBox(element);
    let settings = options;
    const initial = rendererFor(map, settings);
    let { name } = initial;
    const meter = options.meter ?? false;
    const labels = options.labels ?? true;
    const make = (create: CreateRenderer) => create({ meter, animate: settings.animate ?? true, labels });
    renderer = make(initial.create);
    const editable = options.editable ?? false;
    const view = createView({ element, renderer, theme: (next) => themeFor(next, settings), map, editable });
    let shown = map;
    const edits = new Set<(edit: Edit) => void>();
    const emit = (edit: Edit) => {
      for (const listener of edits) listener(edit);
    };
    /** So that a renamed node stays selected. */
    let renaming: { readonly id: string; readonly to: string } | undefined;
    let ui: ReturnType<typeof createEditUi> | undefined;
    let panel: PropertiesPanel | undefined;
    const showPanel = () => {
      panel?.show(shown, themeFor(shown, settings), view.getViewState().selection);
    };
    if (editable) {
      view.on("move", (move) => emit({ type: "move", ...move }));
      view.on("resize", (resize) => emit({ type: "resize", ...resize }));
      view.on("rotate", (turn) => emit({ type: "rotate", ...turn }));
      view.on("scale", (scale) => emit({ type: "scale", ...scale }));
      view.on("connect", (link) => emit({ type: "link", operator: "-->", ...link }));
      view.on("reshape", (shape) => emit({ type: "reshape", ...shape }));
      ui = createEditUi(element, { view, emit, theme: () => themeFor(shown, settings) });
      panel = createPropertiesPanel(element, (edit) => {
        if (edit.type === "rename") renaming = edit;
        try {
          emit(edit);
        } catch (error) {
          renaming = undefined;
          throw error;
        }
      });
      view.on("click", showPanel);
    }

    return {
      ...view,
      on(event, listener) {
        if (event !== "edit") return view.on(event as keyof RendererEvents, listener as never);
        const added = listener as (edit: Edit) => void;
        edits.add(added);
        return () => void edits.delete(added);
      },
      setSelection(selection) {
        view.setSelection(selection);
        ui?.update();
        showPanel();
      },
      dispose() {
        ui?.dispose();
        panel?.dispose();
        view.dispose();
      },
      setMap(next, nextSettings = settings) {
        // Both are looked up before anything changes, so a throw leaves the view as it was.
        themeFor(next, nextSettings);
        const wanted = rendererFor(next, nextSettings);
        const animationChanged = (nextSettings.animate ?? true) !== (settings.animate ?? true);
        settings = nextSettings;
        // Animation is fixed when a renderer is made; the view keeps its state across the swap.
        if (wanted.name !== name || animationChanged) {
          view.setRenderer(make(wanted.create));
          name = wanted.name;
        }
        // A line's id says what it joins, so moving an end renames it: it is still the same statement.
        const { selection } = view.getViewState();
        const index = selection?.kind === "link" ? shown.links.findIndex((link) => link.id === selection.id) : -1;
        view.setMap(next);
        const moved = index >= 0 && next.links.length === shown.links.length ? next.links[index]!.id : undefined;
        if (moved !== undefined && moved !== selection!.id) view.setSelection({ kind: "link", id: moved });
        shown = next;
        const has = (id: string) => next.nodes.some((node) => node.id === id);
        if (renaming && has(renaming.to) && !has(renaming.id)) {
          view.setSelection({ kind: "node", id: renaming.to });
          renaming = undefined;
        }
        ui?.update();
        showPanel();
      },
    };
  } catch (error) {
    try {
      renderer?.dispose();
    } catch {
      // A half-mounted renderer may not dispose cleanly; the box still has to show.
    }
    showErrorBox(element, error instanceof Error ? error.message : String(error));
    return undefined;
  }
};
