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
  getViewState(): ViewState;
  setCamera(camera: Camera): void;
  exportPng(): Promise<Blob>;
  on<E extends keyof RendererEvents>(event: E, listener: (payload: RendererEvents[E]) => void): () => void;
  dispose(): void;
}

export const createView = ({ element, renderer, theme, map: initialMap }: ViewOptions): View => {
  let map = initialMap;
  const themeFor = typeof theme === "function" ? theme : () => theme;
  const initialTheme = themeFor(map);
  let viewState: ViewState = { camera: DEFAULT_CAMERA, collapsed: [] };

  renderer.mount(element);
  renderer.update(map, viewState, initialTheme);
  renderer.on("camera", (camera) => {
    viewState = { ...viewState, camera };
  });

  return {
    setMap(next) {
      const nextTheme = themeFor(next);
      map = next;
      renderer.update(map, viewState, nextTheme);
    },
    getViewState: () => viewState,
    setCamera(camera) {
      viewState = { ...viewState, camera };
      renderer.setCamera(camera);
    },
    exportPng: () => renderer.exportPng(),
    on: (event, listener) => renderer.on(event, listener),
    dispose: () => renderer.dispose(),
  };
};
