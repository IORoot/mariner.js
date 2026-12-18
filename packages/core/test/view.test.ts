import { expect, test } from "vitest";
import { createView, type Camera, type ElementRef, parse, type Renderer, type Theme, type ViewState } from "../src/index.ts";

/** A renderer that only remembers what it was told. */
const fakeRenderer = () => {
  const listeners = new Map<string, Set<(payload: never) => void>>();
  const renderer = {
    drawn: undefined as ViewState | undefined,
    disposed: false,
    emit(event: string, payload: unknown) {
      for (const listener of listeners.get(event) ?? []) listener(payload as never);
    },
    mount() {},
    update(_map: unknown, viewState: ViewState) {
      renderer.drawn = viewState;
    },
    getCamera: () => renderer.drawn!.camera,
    setCamera() {},
    exportPng: async () => new Blob(),
    on(event: string, listener: (payload: never) => void) {
      const set = listeners.get(event) ?? new Set();
      listeners.set(event, set.add(listener));
      return () => void set.delete(listener);
    },
    dispose() {
      renderer.disposed = true;
    },
  };
  return renderer;
};

test("switching renderer keeps the view state and the listeners", async () => {
  const [first, second] = [fakeRenderer(), fakeRenderer()];
  const view = createView({
    element: {} as HTMLElement,
    renderer: first as Renderer,
    theme: {} as Theme,
    map: await parse(""),
  });
  const clicks: (ElementRef | null)[] = [];
  const hovers: (ElementRef | null)[] = [];
  view.on("click", (ref) => clicks.push(ref));
  view.on("hover", (ref) => hovers.push(ref))();
  const camera: Camera = { panX: 3, panY: -2, zoom: 2, yaw: 90 };
  first.emit("camera", camera);
  const before = view.getViewState();

  view.setRenderer(second as Renderer);

  expect(first.disposed).toBe(true);
  expect(second.drawn).toEqual(before);
  expect(second.drawn!.camera).toEqual(camera);
  second.emit("click", null);
  second.emit("hover", null);
  second.emit("camera", { ...camera, yaw: 0 });
  expect(clicks).toEqual([null]);
  expect(hovers).toEqual([]);
  expect(view.getViewState().camera.yaw).toBe(0);
});
