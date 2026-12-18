/**
 * The shared view layer. It owns view state (camera, collapsed containers) so
 * that every renderer behaves the same and switching renderer keeps it.
 */
import type { InfraMap } from "./map.ts";
import type { Camera, Renderer, RendererEvents, Theme, ViewState } from "./renderer.ts";

export const DEFAULT_CAMERA: Camera = { panX: 0, panY: 0, zoom: 1, yaw: 0 };

export interface ViewOptions {
  readonly element: HTMLElement;
  readonly renderer: Renderer;
  /** A function is asked again for each new Map, e.g. to follow its header. */
  readonly theme: Theme | ((map: InfraMap) => Theme);
  readonly map: InfraMap;
}

export interface View {
  setMap(map: InfraMap): void;
  /** Disposes the current renderer and draws with this one; view state and listeners carry over. */
  setRenderer(renderer: Renderer): void;
  getViewState(): ViewState;
  setCamera(camera: Camera): void;
  exportPng(): Promise<Blob>;
  on<E extends keyof RendererEvents>(event: E, listener: (payload: RendererEvents[E]) => void): () => void;
  dispose(): void;
}

export const createView = ({ element, theme, map: initialMap, ...options }: ViewOptions): View => {
  let map = initialMap;
  const themeFor = typeof theme === "function" ? theme : () => theme;
  let currentTheme = themeFor(map);
  let viewState: ViewState = { camera: DEFAULT_CAMERA, collapsed: [] };
  let renderer: Renderer;
  /** Each puts a caller's listener on a renderer; its value takes it off again. */
  const listeners = new Map<(to: Renderer) => () => void, () => void>();

  const use = (next: Renderer) => {
    renderer = next;
    renderer.mount(element);
    renderer.update(map, viewState, currentTheme);
    renderer.on("camera", (camera) => {
      viewState = { ...viewState, camera };
    });
    for (const attach of listeners.keys()) listeners.set(attach, attach(renderer));
  };
  use(options.renderer);

  return {
    setMap(next) {
      currentTheme = themeFor(next);
      map = next;
      renderer.update(map, viewState, currentTheme);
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
    exportPng: () => renderer.exportPng(),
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
