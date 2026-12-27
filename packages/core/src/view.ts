/**
 * The shared view layer. It owns view state (camera, collapsed containers, what
 * is selected) so that every renderer behaves the same and switching renderer
 * keeps it, and says when the selection changes. Of a diagram with Levels it
 * draws one Layer of one Level at a time, with a panel to switch between them.
 */
import { DEFAULT_YAW, diagramMiddle, TILT, UNIT_PX } from "./camera.ts";
import { collapse } from "./collapse.ts";
import { getEntityType } from "./entities.ts";
import { createFade } from "./fade.ts";
import type { MapLevel, MarinerMap, MapNode } from "./map.ts";
import { createPanel } from "./panel.ts";
import type {
  Backdrop,
  Camera,
  DimReach,
  ElementRef,
  Location,
  PictureOptions,
  Renderer,
  RendererEvents,
  Theme,
  ViewState,
} from "./renderer.ts";

export const DEFAULT_CAMERA: Camera = { panX: 0, panY: 0, zoom: 1, yaw: 0 };

export interface ViewOptions {
  readonly element: HTMLElement;
  readonly renderer: Renderer;
  /** A function is asked again for each new Map, e.g. to follow its header. */
  readonly theme: Theme | ((map: MarinerMap) => Theme);
  readonly map: MarinerMap;
  /**
   * Lets the user edit in the view (default false). Edits arrive as events such
   * as `move`; apply them to the Source with `editSource`.
   */
  readonly editable?: boolean;
  /** The global background to start with (see `View.setBackdrop`). */
  readonly backdrop?: Backdrop;
  /** Whether a plain selection dims the rest (default true). See `View.setDimming`. */
  readonly dimming?: boolean;
  /** How far a plain selection lights (default direct neighbours). See `View.setDimReach`. */
  readonly dimReach?: DimReach;
  /** The opacity of what a plain selection leaves out (default 0.2). See `View.setDimOpacity`. */
  readonly dimOpacity?: number;
}

/** A Level, by its place in `View.levels`, and one of its Layers, by its place in that Level. */
export interface LayerRef {
  readonly level: number;
  readonly layer: number;
}

export interface CoreViewEvents extends RendererEvents {
  /** Another Level or Layer is on screen, whether by `show` or because a new Map has it elsewhere or not at all. */
  show: LayerRef;
  /**
   * What is selected has changed, however it did: in the view, by a call, or by a
   * redraw that hid or removed something. Has everything now selected.
   */
  select: readonly ElementRef[];
}

export interface View {
  /** Stays on the Level and Layer of the same names where the new Map has them. */
  setMap(map: MarinerMap): void;
  /** Empty for a diagram without Levels. */
  levels(): readonly MapLevel[];
  /** The Level and Layer last asked for. Not part of the Source. */
  current(): LayerRef;
  /** The Level and Layer drawn now, which lags `current()` until a `show` has changed the screen. */
  onScreen(): LayerRef;
  /**
   * Fades to a Layer of a Level, at once with reduced motion, keeping the camera and what is collapsed. Resolves when
   * it is on screen, or a later call has taken over. Rejects with a `RangeError` for one that isn't there.
   */
  show(level: number, layer?: number): Promise<void>;
  /** Sets the global background, or the theme's with none. Takes effect at once. */
  setBackdrop(backdrop: Backdrop | undefined): void;
  /** Turns the dimming of a plain selection on or off. Takes effect at once. */
  setDimming(dimming: boolean): void;
  /** Sets how far a plain selection lights: direct neighbours, or the whole chain. Takes effect at once. */
  setDimReach(dimReach: DimReach): void;
  /** Sets how much a plain selection dims the rest, from 0 to 1. Takes effect at once. */
  setDimOpacity(dimOpacity: number): void;
  /** Disposes the current renderer and draws with this one; view state and listeners carry over. */
  setRenderer(renderer: Renderer): void;
  getViewState(): ViewState;
  /** Everything selected: what was picked, not what it lights. */
  selected(): readonly ElementRef[];
  setCamera(camera: Camera): void;
  /**
   * Tips the objects (not platforms) to face up, or back. Only in the top view: anywhere else it does nothing, and
   * the flip is cleared when the camera leaves the top view.
   */
  setFlipped(flipped: boolean): void;
  /** Selects as a click would; an element that isn't there selects nothing. Fires no click. */
  setSelection(selection: ElementRef | null): void;
  /**
   * Selects the Node or Link with this id, or nothing without one. Unlike
   * `setSelection`, throws, changing nothing, for an id that is neither, or one
   * hidden in a Collapsed Platform. Fires no click.
   */
  select(id?: string): void;
  /** Selects several nodes together; one alone is an ordinary selection. Fires no click. */
  setGroup(ids: readonly string[]): void;
  /**
   * Selects exactly these Nodes and Links, lighting nothing else with them. Those
   * not on show are dropped. Any other way of selecting goes back to the usual
   * highlighting. Fires no click.
   */
  pick(refs: readonly ElementRef[]): void;
  /**
   * Collapses or opens these Platforms, leaving the rest as they are, and the
   * Source as it is. Throws, changing nothing, for an id that is no Node, a Node
   * that is not a Platform, or collapsing one with nothing on it. Fires no event but
   * `select`, when something selected is hidden.
   */
  setCollapsed(ids: readonly string[], collapsed: boolean): void;
  /**
   * Puts the middle of a Node in the middle of the view, zoomed to be readable,
   * from the angle it is already seen at. Leaves the Source as it is. Throws,
   * changing nothing, for an id that is no Node or one hidden in a Collapsed
   * Platform. Fires no event.
   */
  focus(id: string): void;
  /**
   * The view as it is on screen as a PNG, at device resolution; or the picture `options` ask for, which
   * leaves the view as it was. Rejects if it is too large for the browser to draw: see `pictureLimit`, or if
   * the renderer gives another format than the one asked for.
   */
  exportPng(options?: PictureOptions): Promise<Blob>;
  /** The most image px a side that a picture can have here. */
  pictureLimit(): number;
  /** What is at these client px; see `Renderer.locate`. */
  locate(clientX: number, clientY: number): Location | undefined;
  /** Where a ground point (map x, y) is at client px; see `Renderer.project`. */
  project(x: number, y: number): { readonly x: number; readonly y: number } | undefined;
  on<E extends keyof CoreViewEvents>(event: E, listener: (payload: CoreViewEvents[E]) => void): () => void;
  dispose(): void;
}

/** A Node small enough is shown at this zoom when focused on. */
export const FOCUS_ZOOM = 3;
const radians = (degrees: number) => (degrees * Math.PI) / 180;

/**
 * The camera on `node`, in a view of this many px. Pan is a spot on the ground,
 * so what is aimed at is where the line of sight through the Node's middle meets it.
 */
const focusedOn = (
  map: MarinerMap,
  node: MapNode,
  camera: Camera,
  { clientWidth, clientHeight }: HTMLElement,
): Camera => {
  const middle = diagramMiddle(map.nodes);
  const { position, size } = node;
  // Absent pitch is the isometric view's.
  const azimuth = DEFAULT_YAW + radians(camera.yaw);
  const elevation = camera.pitch === undefined ? TILT : radians(camera.pitch);
  const behind = (position.z + size.height / 2) / Math.tan(elevation);
  // Room to spare round it.
  const fits = Math.min(clientWidth, clientHeight) / (UNIT_PX * 1.25 * Math.hypot(size.width, size.depth, size.height));
  return {
    ...camera,
    panX: position.x + size.width / 2 - behind * Math.sin(azimuth) - middle.x,
    panY: position.y + size.depth / 2 - behind * Math.cos(azimuth) - middle.y,
    // Also when the view has no size to fit into.
    zoom: fits > 0 ? Math.min(FOCUS_ZOOM, fits) : FOCUS_ZOOM,
  };
};

const exists = (map: MarinerMap, ref: ElementRef | null): boolean =>
  ref !== null && (ref.kind === "node" ? map.nodes : map.links).some((element) => element.id === ref.id);

/** The Nodes of every Level, on screen or not: ids are unique across them. */
const everyNode = ({ levels, nodes }: MarinerMap) => levels?.flatMap((level) => level.layers[0]!.nodes) ?? nodes;

/**
 * The containers collapsed in `next`: as they were, except where the Source's
 * `[collapsed]` flag is new or has changed since `previous`.
 */
const collapsedIn = (next: MarinerMap, previous?: MarinerMap, collapsed: readonly string[] = []): string[] => {
  const flags = new Map(previous && everyNode(previous).map((node) => [node.id, Boolean(node.collapsed)]));
  return everyNode(next)
    .filter(({ id, collapsed: flag = false }) => (flags.get(id) === flag ? collapsed.includes(id) : flag))
    .map((node) => node.id);
};

/** The camera in `next`'s header, if it is new or has changed since `previous`. */
const savedSince = ({ header }: MarinerMap, previous: MarinerMap): Camera | undefined => {
  const [saved, before] = [header?.camera, previous.header?.camera];
  const keys = ["panX", "panY", "zoom", "yaw", "pitch", "roll"] as const;
  return saved && keys.some((key) => saved[key] !== before?.[key]) ? saved : undefined;
};

/** The Map of one Layer. The first Layer's is the whole Map itself, which has what `parse` remembers beside it. */
const layerOf = (whole: MarinerMap, { level, layer }: LayerRef): MarinerMap => {
  if (!level && !layer) return whole;
  const { nodes, links } = whole.levels![level]!.layers[layer]!;
  return { ...whole, nodes, links };
};

/** Where the Level and Layer at `ref` of `was` are in `next`, by name. Not `kept` if either has gone. */
const placeIn = (next: MarinerMap, was: MarinerMap, ref: LayerRef) => {
  const before = was.levels?.[ref.level];
  const level = next.levels?.findIndex(({ name }) => name === before?.name) ?? -1;
  const layer = next.levels?.[level]?.layers.findIndex(({ name }) => name === before?.layers[ref.layer]?.name) ?? -1;
  return { ref: { level: Math.max(0, level), layer: Math.max(0, layer) }, kept: layer >= 0 };
};

const same = (a: LayerRef, b: LayerRef) => a.level === b.level && a.layer === b.layer;

export const createView = ({ element, theme, map: initialMap, ...options }: ViewOptions): View => {
  let whole = initialMap;
  /** The Layer on screen: all of `whole`, without Levels. */
  let map = initialMap;
  let current: LayerRef = { level: 0, layer: 0 };
  let onScreen = current;
  /** Goes up when a switch under way is no longer wanted. */
  let turn = 0;
  let switching = Promise.resolve();
  const themeFor = typeof theme === "function" ? theme : () => theme;
  let currentTheme = themeFor(map);
  let viewState: ViewState = {
    camera: map.header?.camera ?? DEFAULT_CAMERA,
    ...(map.header?.camera && { home: map.header.camera }),
    collapsed: collapsedIn(map),
    selection: null,
    ...(options.backdrop && { backdrop: options.backdrop }),
    ...(options.dimming === false && { dimming: false }),
    ...(options.dimReach && { dimReach: options.dimReach }),
    ...(options.dimOpacity !== undefined && { dimOpacity: options.dimOpacity }),
  };
  /** The Map as drawn: `map` with the collapsed containers closed. */
  let visible = collapse(map, viewState.collapsed);
  let renderer: Renderer;
  /** Each puts a caller's listener on a renderer; its value takes it off again. */
  const listeners = new Map<(to: Renderer) => () => void, () => void>();

  /** The view state with nothing of the selection in it but `selection`, still to be set. */
  const unselected = () => {
    const { group: _, groupLinks: __, alone: ___, ...rest } = viewState;
    return rest;
  };

  /** The view state with exactly these selected, as far as they are on show. */
  const picking = (refs: readonly ElementRef[]): ViewState => {
    const there = refs.filter((ref) => exists(visible, ref));
    const ids = (kind: ElementRef["kind"]) => [...new Set(there.filter((ref) => ref.kind === kind).map((r) => r.id))];
    const [nodes, links] = [ids("node"), ids("link")];
    const rest = unselected();
    if (nodes.length + links.length === 0) return { ...rest, selection: null };
    if (nodes.length + links.length === 1) return { ...rest, selection: there[0]!, alone: true };
    return {
      ...rest,
      selection: null,
      ...(nodes.length && { group: nodes }),
      ...(links.length && { groupLinks: links }),
      alone: true,
    };
  };

  /** The view state with these nodes selected, as far as they are on show. */
  const choosing = (selection: ElementRef | null, ids: readonly string[] = []): ViewState => {
    const rest = unselected();
    const there = [...new Set(ids)].filter((id) => exists(visible, { kind: "node", id }));
    if (there.length > 1) return { ...rest, selection: null, group: there };
    const one: ElementRef | null = there.length ? { kind: "node", id: there[0]! } : selection;
    return { ...rest, selection: exists(visible, one) ? one : null };
  };

  const showSelection = () => {
    renderer.setSelection(viewState.selection, viewState.group, viewState);
    tellSelected();
  };

  const select = (selection: ElementRef | null, ids?: readonly string[]) => {
    viewState = choosing(selection, ids);
    showSelection();
  };

  const selected = (): ElementRef[] => {
    const { selection, group = [], groupLinks = [] } = viewState;
    if (selection) return [selection];
    return [
      ...group.map((id): ElementRef => ({ kind: "node", id })),
      ...groupLinks.map((id): ElementRef => ({ kind: "link", id })),
    ];
  };

  const selectListeners = new Set<(refs: readonly ElementRef[]) => void>();
  /** What the listeners were last told of, in any order. */
  let told = "";
  const tellSelected = () => {
    const refs = selected();
    const next = refs
      .map(({ kind, id }) => `${kind} ${id}`)
      .sort()
      .join("\n");
    if (next === told) return;
    told = next;
    for (const listener of selectListeners) listener(refs);
  };

  const showListeners = new Set<(shown: LayerRef) => void>();
  const shownNow = () => {
    const level = whole.levels?.[onScreen.level];
    return JSON.stringify([onScreen, level?.name, level?.layers[onScreen.layer]?.name]);
  };
  let toldShown = shownNow();
  const tellShown = () => {
    const next = shownNow();
    if (next === toldShown) return;
    toldShown = next;
    for (const listener of showListeners) listener(onScreen);
  };
  const fade = createFade(element, () => renderer.exportPng());

  /** Call when `map` or what is collapsed changes. */
  const redraw = () => {
    visible = collapse(map, viewState.collapsed);
    viewState = viewState.alone ? picking(selected()) : choosing(viewState.selection, viewState.group);
    renderer.update(visible, viewState, currentTheme);
    tellSelected();
  };

  const nodeCalled = (id: string): MapNode => {
    const node = map.nodes.find((node) => node.id === id);
    if (!node) throw new Error(`There is no Node "${id}"`);
    return node;
  };
  const holds = (id: string) => map.nodes.some((node) => node.parent === id);

  const setCollapsed = (ids: readonly string[], collapsed: boolean) => {
    for (const id of ids) {
      const { type } = nodeCalled(id);
      if (!holds(id) && !getEntityType(type)?.platform) throw new Error(`"${id}" is not a Platform`);
      if (collapsed && !holds(id)) throw new Error(`"${id}" has nothing on it to collapse`);
    }
    const others = viewState.collapsed.filter((id) => !ids.includes(id));
    viewState = { ...viewState, collapsed: collapsed ? [...others, ...new Set(ids)] : others };
    redraw();
  };

  /** The Node as drawn. Throws if there is none, or a Collapsed Platform hides it. */
  const onShow = (id: string): MapNode => {
    const drawn = visible.nodes.find((node) => node.id === id);
    if (drawn) return drawn;
    // The outermost one that is closed is the block on screen.
    let around = nodeCalled(id).parent;
    while (around !== undefined && !visible.nodes.some((node) => node.id === around))
      around = nodeCalled(around).parent;
    throw new Error(`"${id}" is hidden inside Collapsed "${around}": open it first`);
  };

  /** Straight down, with nothing rolled: the view a flip is for. */
  const looksDown = ({ pitch, roll }: Camera) => pitch === 90 && !roll;

  const moveCamera = (camera: Camera, home = viewState.home) => {
    const { flipped: _, ...rest } = viewState;
    const leftTop = viewState.flipped && !looksDown(camera);
    viewState = { ...(leftTop ? rest : viewState), camera, ...(home && { home }) };
    renderer.setCamera(camera, home);
    if (leftTop) redraw();
  };

  const use = (next: Renderer) => {
    renderer = next;
    renderer.mount(element);
    renderer.setEditable(options.editable ?? false);
    renderer.update(visible, viewState, currentTheme);
    // Ahead of the callers' listeners, so that they see the new selection.
    renderer.on("click", (selection) => {
      viewState = { ...unselected(), selection };
      showSelection();
    });
    renderer.on("toggle", (ref) => {
      const { selection, group = selection?.kind === "node" ? [selection.id] : [], alone } = viewState;
      // Only nodes gather into a group. Elsewhere it just ends a pick, leaving its nodes lit as usual.
      if (ref?.kind !== "node") {
        if (alone) select(null, group);
        return;
      }
      select(null, group.includes(ref.id) ? group.filter((id) => id !== ref.id) : [...group, ref.id]);
    });
    renderer.on("lasso", (ids) => select(null, ids));
    renderer.on("doubleClick", (ref) => {
      if (ref?.kind !== "node" || !holds(ref.id)) return;
      setCollapsed([ref.id], !viewState.collapsed.includes(ref.id));
    });
    renderer.on("camera", (camera) => {
      viewState = { ...viewState, camera };
    });
    for (const attach of listeners.keys()) listeners.set(attach, attach(renderer));
  };
  use(options.renderer);
  const panel = createPanel(
    element,
    { levels: () => whole.levels ?? [], current: () => current, show: (level, layer) => show(level, layer) },
    () => viewState.backdrop?.colour ?? currentTheme.background,
  );
  panel.draw();

  const show = (level: number, layer = 0): Promise<void> => {
    if (!whole.levels?.[level]?.layers[layer])
      return Promise.reject(new RangeError(`There is no layer ${layer} of level ${level}`));
    const asked = { level, layer };
    if (same(asked, current)) return switching;
    current = asked;
    panel.draw();
    const mine = ++turn;
    // Back to what is still on screen: nothing to draw.
    if (same(asked, onScreen)) {
      switching = Promise.resolve();
      return switching;
    }
    const swap = () => {
      onScreen = current;
      map = layerOf(whole, onScreen);
      redraw();
      tellShown();
    };
    switching = fade.across(swap, () => mine === turn);
    return switching;
  };

  return {
    setMap(next) {
      currentTheme = themeFor(next);
      const saved = savedSince(next, whole);
      viewState = {
        ...viewState,
        ...(saved && { camera: saved, home: saved }),
        collapsed: collapsedIn(next, whole, viewState.collapsed),
      };
      const [asked, shown] = [placeIn(next, whole, current), placeIn(next, whole, onScreen)];
      current = asked.ref;
      // A switch under way, or still fading, carries on unless a name it goes between has gone.
      if (asked.kept && shown.kept) onScreen = shown.ref;
      else {
        onScreen = current;
        turn++;
        fade.clear();
      }
      whole = next;
      map = layerOf(whole, onScreen);
      redraw();
      panel.draw();
      tellShown();
    },
    levels: () => whole.levels ?? [],
    current: () => current,
    onScreen: () => onScreen,
    show,
    setRenderer(next) {
      renderer.dispose();
      use(next);
    },
    setFlipped(flipped) {
      const { flipped: _, ...rest } = viewState;
      if (!flipped || !looksDown(viewState.camera)) viewState = rest;
      else viewState = { ...rest, flipped: true };
      redraw();
    },
    setBackdrop(backdrop) {
      const { backdrop: _, ...rest } = viewState;
      viewState = { ...rest, ...(backdrop && { backdrop }) };
      redraw();
      panel.draw();
    },
    setDimming(dimming) {
      viewState = { ...viewState, dimming };
      redraw();
    },
    setDimReach(dimReach) {
      viewState = { ...viewState, dimReach };
      redraw();
    },
    setDimOpacity(dimOpacity) {
      viewState = { ...viewState, dimOpacity };
      redraw();
    },
    getViewState: () => viewState,
    selected,
    setCamera: (camera) => moveCamera(camera, camera),
    setSelection: (selection) => select(selection),
    setGroup: (ids) => select(null, ids),
    pick(refs) {
      viewState = picking(refs);
      showSelection();
    },
    setCollapsed,
    select(id) {
      if (id === undefined) return select(null);
      const kind = map.nodes.some((node) => node.id === id)
        ? "node"
        : map.links.some((link) => link.id === id)
          ? "link"
          : undefined;
      if (!kind) throw new Error(`There is no Node or Link "${id}"`);
      if (kind === "node") onShow(id);
      else if (!exists(visible, { kind, id }))
        throw new Error(`"${id}" is hidden inside a Collapsed Platform: open it first`);
      select({ kind, id });
    },
    focus(id) {
      moveCamera(focusedOn(visible, onShow(id), viewState.camera, element));
    },
    async exportPng(options) {
      const picture = await renderer.exportPng(options);
      const { format = "png" } = options ?? {};
      // A renderer may ignore the options, and give a PNG whatever is asked for.
      if (format !== "png" && picture.type !== (format === "svg" ? "image/svg+xml" : `image/${format}`))
        throw new Error("This renderer can't make that kind of picture: pick another format");
      return picture;
    },
    pictureLimit: () => renderer.pictureLimit?.() ?? Infinity,
    locate: (clientX, clientY) => renderer.locate(clientX, clientY),
    project: (x, y) => renderer.project(x, y),
    on(event, listener) {
      if (event === "select" || event === "show") {
        const set = (event === "select" ? selectListeners : showListeners) as Set<typeof listener>;
        set.add(listener);
        return () => void set.delete(listener);
      }
      const attach = (to: Renderer) => to.on(event as keyof RendererEvents, listener as never);
      listeners.set(attach, attach(renderer));
      return () => {
        listeners.get(attach)?.();
        listeners.delete(attach);
      };
    },
    dispose() {
      turn++;
      fade.clear();
      panel.dispose();
      renderer.dispose();
    },
  };
};
