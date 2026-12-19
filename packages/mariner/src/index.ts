/** The public bundle. Plain TypeScript and Promises. */
import {
  type Band,
  createLiveStore,
  createView,
  type Edit,
  type LiveBatch,
  type LiveMetric,
  type LiveReply,
  type ElementRef,
  type MarinerMap,
  parse,
  registerEntities,
  splitBatch,
  type Renderer,
  type RendererEvents,
  type Theme,
  type View as CoreView,
} from "@mariner/core";
import { basicEntities } from "@mariner/entities-basic";
import { createIsoLowpolyRenderer, lowpolyModels, navy } from "@mariner/renderer-iso-lowpoly";
import { createStyleRenderer, styles } from "@mariner/renderer-iso-styles";
import { createIsoPixelRenderer, gameboy, pico8 } from "@mariner/renderer-iso-pixel";
import { createEditUi } from "./edit-ui.ts";
import { removeErrorBox, showErrorBox } from "./error-box.ts";
import { createMetricList } from "./metric-list.ts";
import { createPropertiesPanel, type PropertiesPanel } from "./properties-panel.ts";

export {
  type Camera,
  DEFAULT_CAMERA,
  entityTypeNames,
  getEntityType,
  type Edit,
  type ElementRef,
  EditError,
  editSource,
  type EntityPack,
  type EntityType,
  extendTheme,
  FONTS,
  fontChoices,
  splitAlpha,
  moveOffset,
  POSITIONS,
  type LabelLook,
  type Band,
  type LiveBatch,
  type LiveMetric,
  type LiveReply,
  type LiveValue,
  type SharedLookKey,
  type MarinerMap,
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
} from "@mariner/core";
export { navy } from "@mariner/renderer-iso-lowpoly";
export { gameboy, pico8, type VoxelSkin, voxSkin } from "@mariner/renderer-iso-pixel";

export { primitiveNames } from "@mariner/entities-basic";
export { createColourPicker, type ColourPickerOptions } from "./colour-picker.ts";
export { run, type RunOptions } from "./run.ts";
export { connectUpdates } from "./update-stream.ts";
export { createUpdateHandler, TOKEN_HEADER, type UpdateHandlerOptions } from "./update-api.ts";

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
  /** The colours it draws in. */
  readonly theme: Theme;
}

/** What draws a Source whose header names no renderer. */
const DEFAULT_RENDERER = "iso-lowpoly";

const renderers = new Map<string, Registered>([
  ["iso-pixel", { create: createIsoPixelRenderer, theme: pico8 }],
  ["gameboy", { create: createIsoPixelRenderer, theme: gameboy }],
  ["iso-lowpoly", { create: createIsoLowpolyRenderer, theme: navy }],
  ...styles.map((style): [string, Registered] => [
    style.name,
    { create: (options) => createStyleRenderer(style, options), theme: style.theme },
  ]),
]);

/**
 * Adds a renderer, which the Source's header can then name. `theme` is the
 * colours it draws in; without one it takes iso-pixel's.
 */
export const registerRenderer = (name: string, create: CreateRenderer, theme: Theme = pico8): void =>
  void renderers.set(name, { create, theme });
export const rendererNames = (): string[] => [...renderers.keys()];

export interface RenderOptions {
  /** A registered renderer's name. Wins over the Source's header. */
  readonly renderer?: string;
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
  /**
   * Milliseconds after a live value arrives before it is stale and shown grey,
   * whatever the Header's `stale-after` says (default that setting, or twice the
   * 30 s poll interval). Read when the view is rendered; changing it later needs
   * a new view.
   */
  readonly staleAfter?: number;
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
   * stay. Throws, changing nothing, if there is no such renderer.
   */
  setMap(map: MarinerMap, options?: RenderOptions): void;
  /**
   * Sets live values on Objects and Links by their ids: a metric's new value
   * replaces its last one and the others stay. Only the latest value is kept, and
   * it is drawn with its unit beside the Object. An id that is in no Node or Link
   * is not applied; the reply lists it, and the known ids in the batch still apply.
   */
  update(batch: LiveBatch): LiveReply;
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
  const registered = renderers.get(name);
  if (!registered) throw new Error(`Unknown renderer "${name}"`);
  return { name, ...registered };
};

const themeFor = (map: MarinerMap, settings: RenderOptions): Theme => rendererFor(map, settings).theme;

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
    const labels = options.labels ?? true;
    const make = (create: CreateRenderer) => create({ meter: settings.meter ?? false, animate: settings.animate ?? true, labels });
    renderer = make(initial.create);
    const editable = options.editable ?? false;
    const view = createView({ element, renderer, theme: (next) => themeFor(next, settings), map, editable });
    let shown = map;
    /** The Map as last set, before live values are put on it. */
    let unlived = map;
    const live = createLiveStore({ staleAfter: options.staleAfter });
    /** Puts the Map back on when the next value goes stale, so a silent poller still turns things grey. */
    let staleTimer: ReturnType<typeof setTimeout> | undefined;
    const scheduleStale = () => {
      clearTimeout(staleTimer);
      const due = live.nextStale();
      if (due !== undefined) staleTimer = setTimeout(() => setMap(unlived), Math.max(0, due - Date.now()));
    };
    const edits = new Set<(edit: Edit) => void>();
    const emit = (edit: Edit) => {
      for (const listener of edits) listener(edit);
    };
    /** So that a renamed node stays selected. */
    let renaming: { readonly id: string; readonly to: string } | undefined;
    let ui: ReturnType<typeof createEditUi> | undefined;
    let panel: PropertiesPanel | undefined;
    const known = (id: string) => [...unlived.nodes, ...unlived.links].some((item) => item.id === id);
    const metricList = createMetricList(element, {
      toggle: (id, metric, on) => {
        live.setShown(id, metric, on);
        setMap(unlived);
      },
      remove: (id, metric) => {
        live.remove(id, metric);
        setMap(unlived);
      },
      setThresholds: (id, metric, bands) => {
        live.setThresholds(id, metric, bands);
        setMap(unlived);
      },
    });
    const showMetrics = () => {
      const { selection } = view.getViewState();
      const id = selection?.id;
      metricList.show(id, id === undefined ? [] : live.metrics(id));
    };
    const showPanel = () => {
      // The Map without live values: the panel reports the Source's colours, not the red of an Object that is down.
      panel?.show(unlived, themeFor(shown, settings), view.getViewState().selection);
      showMetrics();
    };
    if (editable) {
      view.on("move", (move) => emit({ type: "move", ...move }));
      view.on("resize", (resize) => emit({ type: "resize", ...resize }));
      view.on("rotate", (turn) => emit({ type: "rotate", ...turn }));
      view.on("scale", (scale) => emit({ type: "scale", ...scale }));
      view.on("connect", (link) => emit({ type: "link", operator: "-->", ...link }));
      view.on("reshape", (shape) => emit({ type: "reshape", ...shape }));
      const selectAll = () => {
        view.setGroup(shown.nodes.map((node) => node.id));
        showPanel();
      };
      ui = createEditUi(element, { view, emit, selectAll });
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

    const setMap = (next: MarinerMap, nextSettings: RenderOptions = settings): void => {
      const source = next;
      // Live values outlive the Source: they are put back on whatever Map comes next.
      next = live.applyTo(next);
      // Both are looked up before anything changes, so a throw leaves the view as it was.
      themeFor(next, nextSettings);
      const wanted = rendererFor(next, nextSettings);
      const animationChanged = (nextSettings.animate ?? true) !== (settings.animate ?? true);
      const meterChanged = (nextSettings.meter ?? false) !== (settings.meter ?? false);
      settings = nextSettings;
      unlived = source;
      // Animation and the meter are fixed when a renderer is made; the view keeps its state across the swap.
      if (wanted.name !== name || animationChanged || meterChanged) {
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
      scheduleStale();
      const has = (id: string) => next.nodes.some((node) => node.id === id);
      if (renaming && has(renaming.to) && !has(renaming.id)) {
        view.setSelection({ kind: "node", id: renaming.to });
        renaming = undefined;
      }
      showPanel();
    };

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
        showPanel();
      },
      setGroup(ids) {
        view.setGroup(ids);
        showPanel();
      },
      dispose() {
        clearTimeout(staleTimer);
        ui?.dispose();
        panel?.dispose();
        metricList.dispose();
        view.dispose();
      },
      setMap,
      update(batch) {
        const { known: applied, reply } = splitBatch(new Set([...unlived.nodes, ...unlived.links].map((item) => item.id)), batch);
        live.apply(applied);
        setMap(unlived);
        return reply;
      },
      setThresholds(id, metric, bands) {
        live.setThresholds(id, metric, bands);
        setMap(unlived);
      },
      setMetricShown(id, metric, on) {
        live.setShown(id, metric, on);
        setMap(unlived);
      },
      removeMetric(id, metric) {
        if (!known(id)) return { rejected: [{ id, reason: "unknown id" as const }] };
        live.remove(id, metric);
        setMap(unlived);
        return { rejected: [] };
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
