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
  highlighted,
  type InfraMap,
  type Renderer,
  type RendererEvents,
  type Theme,
} from "@infrastructuremap/core";
import { Color, Group, type Object3D, OrthographicCamera, Scene, Vector2, Vector3, WebGLRenderer } from "three";
import { createControls, DEFAULT_YAW, TILT, UNIT_PX } from "./controls.ts";
import { showHighlight } from "./highlight.ts";
import { pickRef } from "./picking.ts";
import { createTooltip, tooltipLines } from "./tooltip.ts";

export interface ThreeDrawing {
  /**
   * Builds the objects for a Map. To make an object pickable, set
   * `userData.ref` (an `ElementRef`) on it or on an ancestor. Geometries and
   * materials in the result are disposed when it is replaced. An object with
   * `userData.label` (a string) has that text shown over its position.
   */
  build(map: InfraMap, theme: Theme): Object3D;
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

  const emit = <E extends keyof RendererEvents>(event: E, payload: RendererEvents[E]) => {
    for (const listener of listeners[event]) listener(payload);
  };

  const draw = () => {
    const host = gl?.domElement.parentElement;
    if (!gl || !host) return;
    const { clientWidth: width, clientHeight: height } = host;
    if (width === 0 || height === 0) return;

    const halfWidth = width / (2 * UNIT_PX * view.zoom);
    const halfHeight = height / (2 * UNIT_PX * view.zoom);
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

    gl.setPixelRatio(window.devicePixelRatio);
    gl.setSize(width, height, false);
    gl.render(scene, camera);

    for (const { anchor, element } of labels) {
      const { x, y } = anchor.getWorldPosition(new Vector3()).project(camera);
      element.style.left = `${Math.round(((x + 1) * width) / 2)}px`;
      element.style.top = `${Math.round(((1 - y) * height) / 2)}px`;
    }
  };

  let map: InfraMap | undefined;
  let tooltip: ReturnType<typeof createTooltip> | undefined;
  let selection: ElementRef | null = null;
  let clearHighlight = () => {};
  /** Where the pointer rests over the canvas, in client px. */
  let pointer: { x: number; y: number } | undefined;

  const pick = (x: number, y: number): ElementRef | null => {
    const bounds = gl!.domElement.getBoundingClientRect();
    return pickRef(
      content,
      camera,
      new Vector2(((x - bounds.left) / bounds.width) * 2 - 1, 1 - ((y - bounds.top) / bounds.height) * 2),
    );
  };

  const hover = (next: ElementRef | null) => {
    if (next?.kind === hovered?.kind && next?.id === hovered?.id) return;
    hovered = next;
    emit("hover", next);
  };

  /** Call when the pointer, the camera or the Map changes: any of them moves what is under it. */
  const point = () => {
    const host = gl?.domElement.parentElement;
    if (!host) return;
    hover(pointer ? pick(pointer.x, pointer.y) : null);
    const lines = map && hovered?.kind === "node" ? tooltipLines(map, hovered.id) : [];
    const bounds = host.getBoundingClientRect();
    tooltip?.show(lines, (pointer?.x ?? 0) - bounds.left, (pointer?.y ?? 0) - bounds.top);
  };

  const highlight = () => {
    clearHighlight();
    clearHighlight = map ? showHighlight(content, highlighted(map, selection)) : () => {};
  };

  return {
    mount(element) {
      gl = new WebGLRenderer({ antialias: false });
      const canvas = gl.domElement;
      canvas.style.cssText = "display:block;width:100%;height:100%";
      const controls = createControls({
        canvas,
        getCamera: () => view,
        onChange(next) {
          view = next;
          draw();
          point();
          emit("camera", next);
        },
      });
      canvas.addEventListener("click", (event) => {
        if (!controls.wasDrag()) emit("click", pick(event.clientX, event.clientY));
      });
      canvas.addEventListener("pointermove", (event) => {
        // The tooltip gets out of the way of a drag.
        pointer = controls.isDragging() ? undefined : { x: event.clientX, y: event.clientY };
        point();
      });
      canvas.addEventListener("pointerleave", () => {
        pointer = undefined;
        point();
      });
      tooltip = createTooltip(element.ownerDocument);
      resetButton = controls.resetButton;
      if (getComputedStyle(element).position === "static") element.style.position = "relative";
      element.append(canvas, overlay, resetButton, tooltip.element);
      resizeObserver = new ResizeObserver(draw);
      resizeObserver.observe(element);
    },

    update(next, viewState, theme) {
      map = next;
      clearHighlight();
      clearHighlight = () => {};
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
      selection = viewState.selection;
      highlight();
      draw();
      point();
    },

    getCamera: () => view,

    setCamera(next) {
      view = next;
      draw();
      point();
    },

    setSelection(next) {
      selection = next;
      highlight();
      draw();
    },

    on(event, listener) {
      listeners[event].add(listener);
      return () => void listeners[event].delete(listener);
    },

    dispose() {
      resizeObserver?.disconnect();
      clearHighlight();
      disposeTree(content);
      content.clear();
      tooltip?.element.remove();
      gl?.domElement.remove();
      overlay.remove();
      resetButton?.remove();
      gl?.dispose();
      gl?.forceContextLoss();
      gl = undefined;
      for (const set of Object.values(listeners)) set.clear();
    },
  };
};
