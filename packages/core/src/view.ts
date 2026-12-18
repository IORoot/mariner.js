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
  readonly theme: Theme;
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
  let viewState: ViewState = { camera: DEFAULT_CAMERA, collapsed: [] };

  renderer.mount(element);
  renderer.update(map, viewState, theme);
  renderer.on("camera", (camera) => {
    viewState = { ...viewState, camera };
  });

  return {
    setMap(next) {
      map = next;
      renderer.update(map, viewState, theme);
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
