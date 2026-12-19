/**
 * The shared view layer. It owns view state (camera, collapsed containers) so
 * that every renderer behaves the same and switching renderer keeps it.
 */
import { collapse } from "./collapse.ts";
import type { MarinerMap } from "./map.ts";
import type { Camera, ElementRef, Location, Renderer, RendererEvents, Theme, ViewState } from "./renderer.ts";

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
}

export interface View {
  setMap(map: MarinerMap): void;
  /** Disposes the current renderer and draws with this one; view state and listeners carry over. */
  setRenderer(renderer: Renderer): void;
  getViewState(): ViewState;
  setCamera(camera: Camera): void;
  /** Selects as a click would; an element that isn't there selects nothing. Fires no event. */
  setSelection(selection: ElementRef | null): void;
  /** Selects several nodes together; one alone is an ordinary selection. Fires no event. */
  setGroup(ids: readonly string[]): void;
  exportPng(): Promise<Blob>;
  /** What is at these client px; see `Renderer.locate`. */
  locate(clientX: number, clientY: number): Location | undefined;
  on<E extends keyof RendererEvents>(event: E, listener: (payload: RendererEvents[E]) => void): () => void;
  dispose(): void;
}

const exists = (map: MarinerMap, ref: ElementRef | null): boolean =>
  ref !== null && (ref.kind === "node" ? map.nodes : map.links).some((element) => element.id === ref.id);

/**
 * The containers collapsed in `next`: as they were, except where the Source's
 * `[collapsed]` flag is new or has changed since `previous`.
 */
const collapsedIn = (next: MarinerMap, previous?: MarinerMap, collapsed: readonly string[] = []): string[] => {
  const flags = new Map(previous?.nodes.map((node) => [node.id, Boolean(node.collapsed)]));
  return next.nodes
    .filter(({ id, collapsed: flag = false }) => (flags.get(id) === flag ? collapsed.includes(id) : flag))
    .map((node) => node.id);
};

/** The camera in `next`'s header, if it is new or has changed since `previous`. */
const savedSince = ({ header }: MarinerMap, previous: MarinerMap): Camera | undefined => {
  const [saved, before] = [header?.camera, previous.header?.camera];
  const keys = ["panX", "panY", "zoom", "yaw", "pitch", "roll"] as const;
  return saved && keys.some((key) => saved[key] !== before?.[key]) ? saved : undefined;
};

export const createView = ({ element, theme, map: initialMap, ...options }: ViewOptions): View => {
  let map = initialMap;
  const themeFor = typeof theme === "function" ? theme : () => theme;
  let currentTheme = themeFor(map);
  let viewState: ViewState = { camera: map.header?.camera ?? DEFAULT_CAMERA, collapsed: collapsedIn(map), selection: null };
  /** The Map as drawn: `map` with the collapsed containers closed. */
  let visible = collapse(map, viewState.collapsed);
  let renderer: Renderer;
  /** Each puts a caller's listener on a renderer; its value takes it off again. */
  const listeners = new Map<(to: Renderer) => () => void, () => void>();

  /** The view state with these nodes selected, as far as they are on show. */
  const choosing = (selection: ElementRef | null, ids: readonly string[] = []): ViewState => {
    const { group: _, ...rest } = viewState;
    const there = [...new Set(ids)].filter((id) => exists(visible, { kind: "node", id }));
    if (there.length > 1) return { ...rest, selection: null, group: there };
    const one: ElementRef | null = there.length ? { kind: "node", id: there[0]! } : selection;
    return { ...rest, selection: exists(visible, one) ? one : null };
  };

  const select = (selection: ElementRef | null, ids?: readonly string[]) => {
    viewState = choosing(selection, ids);
    renderer.setSelection(viewState.selection, viewState.group);
  };

  /** Call when `map` or what is collapsed changes. */
  const redraw = () => {
    visible = collapse(map, viewState.collapsed);
    viewState = choosing(viewState.selection, viewState.group);
    renderer.update(visible, viewState, currentTheme);
  };

  const use = (next: Renderer) => {
    renderer = next;
    renderer.mount(element);
    renderer.setEditable(options.editable ?? false);
    renderer.update(visible, viewState, currentTheme);
    // Ahead of the callers' listeners, so that they see the new selection.
    renderer.on("click", (selection) => {
      const { group: _, ...rest } = viewState;
      viewState = { ...rest, selection };
      renderer.setSelection(selection);
    });
    renderer.on("toggle", (ref) => {
      // Only nodes gather into a group.
      if (ref?.kind !== "node") return;
      const { selection, group = selection?.kind === "node" ? [selection.id] : [] } = viewState;
      select(null, group.includes(ref.id) ? group.filter((id) => id !== ref.id) : [...group, ref.id]);
    });
    renderer.on("doubleClick", (ref) => {
      if (ref?.kind !== "node" || !map.nodes.some((node) => node.parent === ref.id)) return;
      const { collapsed } = viewState;
      const others = collapsed.filter((id) => id !== ref.id);
      viewState = { ...viewState, collapsed: others.length < collapsed.length ? others : [...collapsed, ref.id] };
      redraw();
    });
    renderer.on("camera", (camera) => {
      viewState = { ...viewState, camera };
    });
    for (const attach of listeners.keys()) listeners.set(attach, attach(renderer));
  };
  use(options.renderer);

  return {
    setMap(next) {
      currentTheme = themeFor(next);
      const camera = savedSince(next, map) ?? viewState.camera;
      viewState = { ...viewState, camera, collapsed: collapsedIn(next, map, viewState.collapsed) };
      map = next;
      redraw();
    },
    setRenderer(next) {
      renderer.dispose();
      use(next);
    },
    getViewState: () => viewState,
    setCamera(camera) {
      viewState = { ...viewState, camera };
      renderer.setCamera(camera);
    },
    setSelection: (selection) => select(selection),
    setGroup: (ids) => select(null, ids),
    exportPng: () => renderer.exportPng(),
    locate: (clientX, clientY) => renderer.locate(clientX, clientY),
    on(event, listener) {
      const attach = (to: Renderer) => to.on(event, listener);
      listeners.set(attach, attach(renderer));
      return () => {
        listeners.get(attach)?.();
        listeners.delete(attach);
      };
    },
    dispose: () => renderer.dispose(),
  };
};
