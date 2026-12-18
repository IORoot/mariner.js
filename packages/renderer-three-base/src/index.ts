/**
 * Shared machinery for Three.js renderers: an isometric orthographic camera
 * and its controls, render-on-demand, resizing, picking and events. A concrete renderer only
 * says how to draw a Map.
 *
 * World axes: Map x → three x, Map y → three z, Map z (elevation) → three y.
 */
import {
  type Camera,
  DEFAULT_CAMERA,
  type ElementRef,
  type InfraMap,
  type Renderer,
  type RendererEvents,
  type Theme,
} from "@infrastructuremap/core";
import { Color, Group, type Object3D, OrthographicCamera, Raycaster, Scene, Vector2, Vector3, WebGLRenderer } from "three";
import { createControls, DEFAULT_YAW, TILT, UNIT_PX } from "./controls.ts";

export interface ThreeDrawing {
  /**
   * Builds the objects for a Map. To make an object pickable, set
   * `userData.ref` (an `ElementRef`) on it or on an ancestor. Geometries and
   * materials in the result are disposed when it is replaced. An object with
   * `userData.label` (a string) has that text shown over its position.
   */
  build(map: InfraMap, theme: Theme): Object3D;
  /**
   * CSS px per rendered pixel (default 1), rounded to whole device pixels. The
   * canvas is scaled up with no smoothing.
   */
  readonly pixelSize?: number;
  /** Replaces the plain `renderer.render(scene, camera)`, e.g. to post-process. */
  render?(renderer: WebGLRenderer, scene: Scene, camera: OrthographicCamera, frame: Frame): void;
  /** Frees whatever `render` allocated. */
  dispose?(): void;
}

export interface Frame {
  readonly theme: Theme;
  /** World units covered by one rendered pixel. */
  readonly unitsPerPixel: number;
}

const CAMERA_DISTANCE = 1000;

const disposeTree = (root: Object3D) => {
  root.traverse((object) => {
    const { geometry, material } = object as { geometry?: { dispose(): void }; material?: unknown };
    geometry?.dispose();
    for (const one of [material].flat()) (one as { dispose?(): void } | undefined)?.dispose?.();
  });
};

export const createThreeRenderer = (drawing: ThreeDrawing): Renderer => {
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, CAMERA_DISTANCE * 4);
  const content = new Group();
  const centre = new Vector3();
  const raycaster = new Raycaster();
  const listeners: { [E in keyof RendererEvents]: Set<(payload: RendererEvents[E]) => void> } = {
    click: new Set(),
    hover: new Set(),
    camera: new Set(),
  };
  scene.add(content);
  // Plain text over the canvas at full resolution. Just enough for link labels.
  const overlay = document.createElement("div");
  overlay.style.cssText = "position:absolute;inset:0;overflow:hidden;pointer-events:none";
  let labels: { anchor: Object3D; element: HTMLElement }[] = [];

  let view: Camera = DEFAULT_CAMERA;
  let gl: WebGLRenderer | undefined;
  let resizeObserver: ResizeObserver | undefined;
  let resetButton: HTMLButtonElement | undefined;
  let hovered: ElementRef | null = null;
  let theme: Theme | undefined;

  const emit = <E extends keyof RendererEvents>(event: E, payload: RendererEvents[E]) => {
    for (const listener of listeners[event]) listener(payload);
  };

  const draw = () => {
    const host = gl?.domElement.parentElement;
    if (!gl || !host || !theme) return;
    const { clientWidth: width, clientHeight: height } = host;
    if (width === 0 || height === 0) return;

    // Every rendered pixel covers the same whole number of device pixels, so the
    // canvas may overhang its host by part of one.
    const ratio = window.devicePixelRatio;
    const scale = Math.max(1, Math.round((drawing.pixelSize ?? 1) * ratio));
    const columns = Math.ceil((width * ratio) / scale);
    const rows = Math.ceil((height * ratio) / scale);
    const cssWidth = (columns * scale) / ratio;
    const cssHeight = (rows * scale) / ratio;

    const halfWidth = cssWidth / (2 * UNIT_PX * view.zoom);
    const halfHeight = cssHeight / (2 * UNIT_PX * view.zoom);
    camera.left = -halfWidth;
    camera.right = halfWidth;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();

    const yaw = DEFAULT_YAW + (view.yaw * Math.PI) / 180;
    const target = new Vector3(centre.x + view.panX, centre.y, centre.z + view.panY);
    camera.position
      .set(Math.cos(TILT) * Math.sin(yaw), Math.sin(TILT), Math.cos(TILT) * Math.cos(yaw))
      .multiplyScalar(CAMERA_DISTANCE)
      .add(target);
    camera.lookAt(target);

    gl.domElement.style.width = `${cssWidth}px`;
    gl.domElement.style.height = `${cssHeight}px`;
    gl.setSize(columns, rows, false);
    if (drawing.render) drawing.render(gl, scene, camera, { theme, unitsPerPixel: (2 * halfWidth) / columns });
    else gl.render(scene, camera);

    for (const { anchor, element } of labels) {
      const { x, y } = anchor.getWorldPosition(new Vector3()).project(camera);
      element.style.left = `${Math.round(((x + 1) * cssWidth) / 2)}px`;
      element.style.top = `${Math.round(((1 - y) * cssHeight) / 2)}px`;
    }
  };

  const pick = (event: MouseEvent): ElementRef | null => {
    const bounds = gl!.domElement.getBoundingClientRect();
    const pointer = new Vector2(
      ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      1 - ((event.clientY - bounds.top) / bounds.height) * 2,
    );
    raycaster.setFromCamera(pointer, camera);
    for (let object: Object3D | null = raycaster.intersectObject(content)[0]?.object ?? null; object; object = object.parent) {
      if (object.userData.ref) return object.userData.ref as ElementRef;
    }
    return null;
  };

  const hover = (next: ElementRef | null) => {
    if (next?.kind === hovered?.kind && next?.id === hovered?.id) return;
    hovered = next;
    emit("hover", next);
  };

  return {
    mount(element) {
      gl = new WebGLRenderer({ antialias: false });
      const canvas = gl.domElement;
      canvas.style.cssText = "position:absolute;top:0;left:0;image-rendering:pixelated";
      const controls = createControls({
        canvas,
        getCamera: () => view,
        onChange(next) {
          view = next;
          draw();
          emit("camera", next);
        },
      });
      canvas.addEventListener("click", (event) => {
        if (!controls.wasDrag()) emit("click", pick(event));
      });
      canvas.addEventListener("pointermove", (event) => {
        if (!controls.isDragging()) hover(pick(event));
      });
      canvas.addEventListener("pointerleave", () => hover(null));
      resetButton = controls.resetButton;
      if (getComputedStyle(element).position === "static") element.style.position = "relative";
      const frame = document.createElement("div");
      frame.style.cssText = "position:relative;width:100%;height:100%;overflow:hidden";
      frame.append(canvas);
      element.append(frame, overlay, resetButton);
      resizeObserver = new ResizeObserver(draw);
      resizeObserver.observe(element);
    },

    update(map, viewState, nextTheme) {
      theme = nextTheme;
      disposeTree(content);
      content.clear();
      content.add(drawing.build(map, theme));
      scene.background = new Color(theme.background);
      labels = [];
      content.traverse((anchor) => {
        if (typeof anchor.userData.label !== "string") return;
        const element = document.createElement("span");
        element.textContent = anchor.userData.label;
        element.style.cssText =
          "position:absolute;transform:translate(4px,-100%);white-space:nowrap;padding:0 3px;" +
          "font:12px monospace;color:#fff1e8;background:#000";
        labels.push({ anchor, element });
      });
      overlay.replaceChildren(...labels.map((label) => label.element));

      const max = (values: number[]) => Math.max(0, ...values);
      centre.set(
        max(map.nodes.map((n) => n.position.x + n.size.width)) / 2,
        0,
        max(map.nodes.map((n) => n.position.y + n.size.depth)) / 2,
      );
      view = viewState.camera;
      draw();
    },

    getCamera: () => view,

    setCamera(next) {
      view = next;
      draw();
    },

    on(event, listener) {
      listeners[event].add(listener);
      return () => void listeners[event].delete(listener);
    },

    dispose() {
      resizeObserver?.disconnect();
      disposeTree(content);
      content.clear();
      drawing.dispose?.();
      gl?.domElement.parentElement?.remove();
      overlay.remove();
      resetButton?.remove();
      gl?.dispose();
      gl?.forceContextLoss();
      gl = undefined;
      for (const set of Object.values(listeners)) set.clear();
    },
  };
};
