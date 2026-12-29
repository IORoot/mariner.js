/** The public bundle. Plain TypeScript and Promises. */
import {
  type Backdrop,
  type Band,
  createView,
  type Edit,
  type LiveBatch,
  type LiveMetric,
  type LiveReply,
  type ElementRef,
  joinAlpha,
  type MapLink,
  type MarinerMap,
  parse,
  registerEntities,
  splitAlpha,
  extendTheme,
  type Renderer,
  type Theme,
  type ThemeChanges,
  type View as CoreView,
  type CoreViewEvents,
  type DimReach,
  DEFAULT_DIM_OPACITY,
  mapOfLayer,
} from "@mariner/core";
import { createIsoLowpolyRenderer, hexFor, lowpolyModels, navy } from "@mariner/renderer-iso-lowpoly";
import { createStyleRenderer, styles } from "@mariner/renderer-iso-styles";
import { createIsoPixelRenderer, paintOf, pico8 } from "@mariner/renderer-iso-pixel";
import { createEditUi } from "./edit-ui.ts";
import { removeErrorBox, showErrorBox } from "./error-box.ts";
import { createLiveView } from "./live-view.ts";
import "./packs.ts";
import { createPropertiesPanel, type PropertiesPanel } from "./properties-panel.ts";

export {
  ARRANGE_METHODS,
  ARRANGE_SPACING,
  type ArrangeMethod,
  type ArrangeOptions,
  arrangement,
  type Camera,
  DEFAULT_CAMERA,
  entityTypeNames,
  getEntityType,
  iconNames,
  isWordsType,
  type Edit,
  type ElementRef,
  type LayerRef,
  EditError,
  editSource,
  type EntityPack,
  type EntityType,
  extendTheme,
  FONTS,
  fontChoices,
  LABEL_STYLES,
  TEMPLATE_PRESETS,
  DEFAULT_TEMPLATE,
  type LabelStyleKind,
  splitAlpha,
  moveOffset,
  NODE_SIDES,
  POSITIONS,
  type Point,
  roundPoint,
  type LabelLook,
  type Band,
  ago,
  type LiveBatch,
  type LiveMetric,
  type LiveReply,
  type LiveValue,
  type SharedLookKey,
  type MarinerMap,
  type MapLayer,
  type MapLevel,
  type MapLink,
  type MapNode,
  type LinkOperator,
  type Location,
  type NodeMove,
  parse,
  ParseError,
  type PictureFormat,
  type PictureOptions,
  type Backdrop,
  type BackdropGrid,
  topLabelOn,
  everyElement,
  mapOfLayer,
  previousFor,
  sourceSpans,
  registerEntities,
  registerIcons,
  type Renderer,
  type RendererEvents,
  setIconUrlLoading,
  type Theme,
  TRAFFIC,
  UnknownEntityError,
  ARROW_SIZE_WORDS,
  ARROWHEADS,
  HEAD_SHAPES,
  DEFAULT_ARROW_SIZE,
  DEFAULT_THICKNESS,
  LINE_STYLES,
  THICKNESS_WORDS,
  type ArrowHeads,
  type HeadShape,
  type ArrowSize,
  type LineStyle,
  type Thickness,
  type TrafficWidth,
  type ViewState,
} from "@mariner/core";
export { navy } from "@mariner/renderer-iso-lowpoly";
export { pico8, type VoxelSkin, voxSkin } from "@mariner/renderer-iso-pixel";

export { flatShapeNames, primitiveNames } from "@mariner/entities-basic";
export { pictureSize, type Size } from "@mariner/renderer-three-base";
/** What an Entity pack draws a type with, under the skin name `shared-drawing`, for every modelled renderer. */
export type { Brush, Gadget, Paint } from "@mariner/renderer-three-base/brush";
/** A Label's Markdown or HTML, made safe to show outside the diagram. */
export { richText } from "@mariner/renderer-three-base";
export { canListFonts, fontMenu, installedFonts, loadInstalledFonts } from "./system-fonts.ts";
export { createColourPicker, type ColourPickerOptions } from "./colour-picker.ts";
export { run, type RunOptions } from "./run.ts";
export { librarySections, type LibrarySection, type SectionGroup, type SectionName } from "./sections.ts";
export { connectUpdates } from "./update-stream.ts";
export { createUpdateHandler, type UpdateHandlerOptions } from "./update-api.ts";
export { TOKEN_HEADER } from "@mariner/core/protocol";

registerEntities(lowpolyModels);

/** A renderer without a performance meter, animation or labels can ignore these. */
type CreateRenderer = (options?: {
  readonly meter?: boolean;
  readonly animate?: boolean;
  readonly labels?: boolean;
}) => Renderer;

interface Registered {
  readonly create: CreateRenderer;
  /** The colours it draws in. */
  readonly theme: Theme;
  /** How it draws a colour written in the Source; absent is as written. */
  readonly paint?: typeof paintOf;
}

/** What draws a Source whose header names no renderer. */
const DEFAULT_RENDERER = "standard";

const renderers = new Map<string, Registered>([
  ["iso-pixel", { create: createIsoPixelRenderer, theme: pico8, paint: paintOf }],
  ["iso-lowpoly", { create: createIsoLowpolyRenderer, theme: navy }],
  ...styles.map((style): [string, Registered] => [
    style.name,
    { create: (options) => createStyleRenderer(style, options), theme: style.theme },
  ]),
]);

const registeredAs = (name: string): Registered => {
  const registered = renderers.get(name);
  if (!registered) throw new Error(`Unknown renderer "${name}"`);
  return registered;
};

/**
 * Adds a renderer, which the Source's header can then name. `theme` is the
 * colours it draws in; without one it takes iso-pixel's.
 */
export const registerRenderer = (name: string, create: CreateRenderer, theme: Theme = pico8): void =>
  void renderers.set(name, { create, theme });

/**
 * Adds a renderer that draws as `from` does, in its theme with `changes`, which
 * merge as in `extendTheme`. It is registered as `changes.name`; giving `from`'s
 * own name recolours that renderer. Throws if there is no renderer `from`.
 */
export const recolourRenderer = (from: string, changes: ThemeChanges): void => {
  const registered = registeredAs(from);
  renderers.set(changes.name, { ...registered, theme: extendTheme(registered.theme, changes) });
};

export const rendererNames = (): string[] => [...renderers.keys()];

export interface RenderOptions {
  /** A registered renderer's name. Wins over the Source's header. */
  readonly renderer?: string;
  /** Whether the performance meter starts shown (default false). `P` toggles it either way. */
  readonly meter?: boolean;
  /** Whether names are drawn over the diagram and on its platforms (default true). */
  readonly labels?: boolean;
  /** Whether a plain click dims what it doesn't light, leaving only it and its links and ends lit (default true). Changes take effect at once. */
  readonly dimming?: boolean;
  /** How far a plain click lights what it dims around: its direct neighbours (default), or the whole chain of links from it. Changes take effect at once. */
  readonly dimReach?: DimReach;
  /** The opacity of what a plain click leaves out, from 0 (invisible) to 1 (unchanged), default 0.2. Changes take effect at once. */
  readonly dimOpacity?: number;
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
  /**
   * Milliseconds after a live value arrives before it is stale and shown grey,
   * whatever the Header's `stale-after` says (default that setting, or twice the
   * 30 s poll interval). Read when the view is rendered; changing it later needs
   * a new view.
   */
  readonly staleAfter?: number;
  /** The global background and grid behind the diagram, in place of the theme's background. Changes take effect at once. */
  readonly background?: Backdrop;
}

export interface ViewEvents extends CoreViewEvents {
  /**
   * Every change the user makes in an editable view, moves included. A listener
   * that throws, as `editSource` does for an id that is taken, has the message
   * shown in the properties panel if the change came from there. With Levels,
   * its `where` is the Level and Layer it was made on.
   */
  edit: Edit;
  /** Values have arrived, been removed, gone stale or changed colour: `metrics` has the news. */
  live: undefined;
}

export interface View extends Omit<CoreView, "setMap" | "setRenderer" | "on"> {
  /** Returns a function that removes the listener. */
  on<E extends keyof ViewEvents>(event: E, listener: (payload: ViewEvents[E]) => void): () => void;
  /**
   * `options` replace those the view was drawn with; camera and collapse state
   * stay. Throws, changing nothing, if there is no such renderer.
   */
  setMap(map: MarinerMap, options?: RenderOptions): void;
  /**
   * Sets live values on Objects and Links by their ids: a metric's new value
   * replaces its last one and the others stay. Only the latest value is kept, and
   * it is drawn with its unit beside the Object. Of a diagram with Levels, an id on
   * any Level counts and keeps its value until it is shown. An id that is in no Node or Link
   * is not applied; the reply lists it, and the known ids in the batch still apply.
   */
  update(batch: LiveBatch): LiveReply;
  /**
   * Every metric an Object or Link has had, shown or not, with its latest value and
   * the colour the diagram draws it in. In the order they first arrived.
   */
  metrics(id: string): readonly LiveMetric[];
  /**
   * Shows or hides one metric on an Object or Link. A new metric starts hidden,
   * and a hidden one keeps its value. This changes the view, not the Source.
   */
  setMetricShown(id: string, metric: string, shown: boolean): void;
  /**
   * Sets the colour bands of one percentage metric on an Object or Link, from the
   * lowest `from` up, in place of the defaults (green, amber from 70, red from 90).
   * Omit `bands` to go back to the defaults. This changes the view, not the Source.
   */
  setThresholds(id: string, metric: string, bands?: readonly Band[]): void;
  /**
   * Deletes one metric from an Object or Link: its value and its listing. Deleting
   * a metric it never had succeeds. An id that is in no Node or Link is not applied;
   * the reply names it. The metric returns on its next update, hidden.
   */
  removeMetric(id: string, metric: string): LiveReply;
}

/** Throws if the setting, or the header, asks for a renderer there isn't. */
const rendererFor = ({ header }: MarinerMap, { renderer: setting }: RenderOptions) => {
  const name = setting ?? header?.renderer ?? DEFAULT_RENDERER;
  return { name, ...registeredAs(name) };
};

const themeFor = (map: MarinerMap, settings: RenderOptions): Theme => rendererFor(map, settings).theme;

/**
 * The CSS colours of a Link's line, its opacity included, and of what it is drawn
 * on, for showing the line outside the diagram. `options` are those the diagram is drawn with.
 */
export const linkColours = (
  map: MarinerMap,
  { color }: Pick<MapLink, "color">,
  options: RenderOptions = {},
): { readonly line: string; readonly background: string } => {
  const { theme, paint = hexFor } = rendererFor(map, options);
  const [written, opacity] = color ? splitAlpha(color) : [undefined, 1];
  return { line: joinAlpha(paint(theme, written, theme.roles.link!), opacity), background: theme.background };
};

/**
 * Draws a diagram into `element`, which needs a size. `diagram` is its Source, or
 * the Map `parse` made of it, which is drawn as it is and not laid out again.
 * Never rejects: if the diagram can't be drawn, `element` shows an error box and
 * the result is `undefined`. Use `parse` to get the error itself.
 */
export const render = async (
  diagram: string | MarinerMap,
  element: HTMLElement,
  options: RenderOptions = {},
): Promise<View | undefined> => {
  let renderer: Renderer | undefined;
  try {
    // A Map is passed on as the same object: what `parse` remembers of its layout is kept beside it.
    const map = typeof diagram === "string" ? await parse(diagram) : diagram;
    removeErrorBox(element);
    let settings = options;
    const initial = rendererFor(map, settings);
    let { name } = initial;
    const make = (create: CreateRenderer) =>
      create({ meter: settings.meter ?? false, animate: settings.animate ?? true, labels: settings.labels ?? true });
    renderer = make(initial.create);
    const editable = options.editable ?? false;
    const view = createView({
      element,
      renderer,
      theme: (next) => themeFor(next, settings),
      map,
      editable,
      ...(options.background && { backdrop: options.background }),
      ...(options.dimming === false && { dimming: false }),
      ...(options.dimReach && { dimReach: options.dimReach }),
      ...(options.dimOpacity !== undefined && { dimOpacity: options.dimOpacity }),
    });
    let shown = map;
    const liveListeners = new Set<() => void>();
    const live = createLiveView({
      element,
      map,
      staleAfter: options.staleAfter,
      redraw: () => setMap(live.source),
      changed() {
        for (const listener of liveListeners) listener();
      },
    });
    const edits = new Set<(edit: Edit) => void>();
    /** Every edit says which Level and Layer it was made on, so that a queued one can't land on another. */
    const emit = (edit: Edit) => {
      const made = view.levels().length ? { ...edit, where: view.onScreen() } : edit;
      for (const listener of edits) listener(made);
    };
    /** `map` as its Layer on screen has it: itself without Levels. */
    const onLayer = (map: MarinerMap): MarinerMap => mapOfLayer(map, view.onScreen());
    /** So that a renamed node stays selected. */
    let renaming: { readonly id: string; readonly to: string } | undefined;
    /** Links a Delete asked to remove. Their ids may pass to Links that stay, which mustn't be selected. */
    let deleting: ReadonlySet<string> | undefined;
    let ui: ReturnType<typeof createEditUi> | undefined;
    let panel: PropertiesPanel | undefined;
    const showPanel = () => {
      // The Map without live values: the panel reports the Source's colours, not the red of an Object that is down.
      panel?.show(onLayer(live.source), themeFor(shown, settings), view.getViewState().selection);
      live.showList(view.getViewState().selection);
    };
    if (editable) {
      view.on("move", (move) => emit({ type: "move", ...move }));
      view.on("resize", (resize) => emit({ type: "resize", ...resize }));
      view.on("rotate", (turn) => emit({ type: "rotate", ...turn }));
      view.on("scale", (scale) => emit({ type: "scale", ...scale }));
      view.on("connect", (link) => emit({ type: "link", operator: "-->", ...link }));
      view.on("reshape", (shape) => emit({ type: "reshape", ...shape }));
      const selectAll = () => {
        view.setGroup(onLayer(shown).nodes.map((node) => node.id));
        showPanel();
      };
      ui = createEditUi(element, {
        view,
        selectAll,
        emit(edit) {
          if (edit.type === "delete")
            deleting = new Set(view.selected().flatMap((ref) => (ref.kind === "link" ? [ref.id] : [])));
          emit(edit);
        },
      });
      panel = createPropertiesPanel(element, (edit) => {
        if (edit.type === "rename") renaming = edit;
        try {
          emit(edit);
        } catch (error) {
          renaming = undefined;
          throw error;
        }
      });
    }
    view.on("click", showPanel);
    view.on("toggle", showPanel);
    view.on("lasso", showPanel);
    // Another Level or Layer may have dropped the selection.
    view.on("show", showPanel);

    let previousBackdrop = options.background;
    const setMap = (next: MarinerMap, nextSettings: RenderOptions = settings): void => {
      const source = next;
      // Live values outlive the Source: they are put back on whatever Map comes next.
      next = live.withValues(next);
      // Both are looked up before anything changes, so a throw leaves the view as it was.
      themeFor(next, nextSettings);
      const wanted = rendererFor(next, nextSettings);
      const animationChanged = (nextSettings.animate ?? true) !== (settings.animate ?? true);
      const meterChanged = (nextSettings.meter ?? false) !== (settings.meter ?? false);
      const labelsChanged = (nextSettings.labels ?? true) !== (settings.labels ?? true);
      if ((nextSettings.dimming ?? true) !== (settings.dimming ?? true)) view.setDimming(nextSettings.dimming ?? true);
      if ((nextSettings.dimReach ?? "neighbours") !== (settings.dimReach ?? "neighbours"))
        view.setDimReach(nextSettings.dimReach ?? "neighbours");
      if ((nextSettings.dimOpacity ?? DEFAULT_DIM_OPACITY) !== (settings.dimOpacity ?? DEFAULT_DIM_OPACITY))
        view.setDimOpacity(nextSettings.dimOpacity ?? DEFAULT_DIM_OPACITY);
      settings = nextSettings;
      // Animation, the meter and labels are fixed when a renderer is made; the view keeps its state across the swap.
      if (wanted.name !== name || animationChanged || meterChanged || labelsChanged) {
        view.setRenderer(make(wanted.create));
        name = wanted.name;
      }
      const [was, coming] = [onLayer(shown), onLayer(next)];
      // Fewer Links: the Delete has been made. Not so for one that was refused, whose Map comes back as it was.
      if (deleting && coming.links.length < was.links.length) {
        const selected = view.selected();
        const kept = selected.filter((ref) => ref.kind !== "link" || !deleting!.has(ref.id));
        if (kept.length < selected.length) view.pick(kept);
        deleting = undefined;
      }
      // A line's id says what it joins, so moving an end renames it: it is still the same statement.
      const { selection, alone } = view.getViewState();
      const index = selection?.kind === "link" ? was.links.findIndex((link) => link.id === selection.id) : -1;
      /** Selects again under a new id, lit as it was. */
      const reselect = (ref: ElementRef) => (alone ? view.pick([ref]) : view.setSelection(ref));
      // Compared by value: the playground passes a new object with each refresh.
      if (JSON.stringify(nextSettings.background) !== JSON.stringify(previousBackdrop))
        view.setBackdrop(nextSettings.background);
      previousBackdrop = nextSettings.background;
      view.setMap(next);
      const moved = index >= 0 && coming.links.length === was.links.length ? coming.links[index]!.id : undefined;
      if (moved !== undefined && moved !== selection!.id) reselect({ kind: "link", id: moved });
      shown = next;
      live.drew(source);
      const has = (id: string) => coming.nodes.some((node) => node.id === id);
      if (renaming && has(renaming.to) && !has(renaming.id)) {
        reselect({ kind: "node", id: renaming.to });
        renaming = undefined;
      }
      showPanel();
    };

    return {
      ...view,
      on(event, listener) {
        if (event === "live") {
          const added = listener as () => void;
          liveListeners.add(added);
          return () => void liveListeners.delete(added);
        }
        if (event !== "edit") return view.on(event as keyof CoreViewEvents, listener as never);
        const added = listener as (edit: Edit) => void;
        edits.add(added);
        return () => void edits.delete(added);
      },
      setSelection(selection) {
        view.setSelection(selection);
        showPanel();
      },
      select(id) {
        view.select(id);
        showPanel();
      },
      setGroup(ids) {
        view.setGroup(ids);
        showPanel();
      },
      pick(refs) {
        view.pick(refs);
        showPanel();
      },
      setCollapsed(ids, collapsed) {
        view.setCollapsed(ids, collapsed);
        showPanel();
      },
      dispose() {
        live.dispose();
        ui?.dispose();
        panel?.dispose();
        view.dispose();
      },
      setMap,
      update: live.update,
      metrics: live.metrics,
      setThresholds: live.setThresholds,
      setMetricShown: live.setShown,
      removeMetric: live.remove,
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
