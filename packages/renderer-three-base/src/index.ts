/**
 * Shared machinery for Three.js renderers: an isometric orthographic camera
 * and its controls, labels, performance meter, moving nodes, render-on-demand, resizing, picking and events. A concrete renderer only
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
import { exportPng } from "./export.ts";
import { showHighlight } from "./highlight.ts";
import { createLabelOverlay } from "./labels.ts";
import { createMeter } from "./meter.ts";
import { createMotion } from "./motion.ts";
import { pickRef } from "./picking.ts";
import { createTooltip, tooltipLines } from "./tooltip.ts";

export interface ThreeDrawing {
  /**
   * Builds the objects for a Map. To make an object pickable, set
   * `userData.ref` (an `ElementRef`) on it or on an ancestor. Geometries and
   * materials in the result are disposed when it is replaced. Nodes are labelled
   * already; `userData.label` (a string) labels any other object. Call
   * `redraw` if the objects change later, e.g. when an image arrives.
   */
  build(map: InfraMap, theme: Theme, redraw?: () => void): Object3D;
  /** Resolves once nothing in the last `build` is still loading. */
  settled?(): Promise<void>;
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

export interface ThreeRendererOptions {
  /** Whether the performance meter starts shown (default false). `P` toggles it either way. */
  readonly meter?: boolean;
}

const CAMERA_DISTANCE = 1000;

const disposeTree = (root: Object3D) => {
  root.traverse((object) => {
    const { geometry, material } = object as { geometry?: { dispose(): void }; material?: unknown };
    geometry?.dispose();
    for (const one of [material].flat()) (one as { dispose?(): void } | undefined)?.dispose?.();
  });
};

export const createThreeRenderer = (drawing: ThreeDrawing, options: ThreeRendererOptions = {}): Renderer => {
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, CAMERA_DISTANCE * 4);
  const content = new Group();
  const centre = new Vector3();
  const listeners: { [E in keyof RendererEvents]: Set<(payload: RendererEvents[E]) => void> } = {
    click: new Set(),
    doubleClick: new Set(),
    hover: new Set(),
    camera: new Set(),
  };
  scene.add(content);

  let view: Camera = DEFAULT_CAMERA;
  let gl: WebGLRenderer | undefined;
  let resizeObserver: ResizeObserver | undefined;
  let resetButton: HTMLButtonElement | undefined;
  let labels: ReturnType<typeof createLabelOverlay> | undefined;
  let meter: ReturnType<typeof createMeter> | undefined;
  let hovered: ElementRef | null = null;
  let theme: Theme | undefined;
  let shown: InfraMap | undefined;

  const emit = <E extends keyof RendererEvents>(event: E, payload: RendererEvents[E]) => {
    for (const listener of listeners[event]) listener(payload);
  };

  /** Returns the device pixels per rendered pixel, or nothing if there is nowhere to draw. */
  const draw = (): number | undefined => {
    const host = gl?.domElement.parentElement;
    if (!gl || !host || !theme) return;
    const { clientWidth: width, clientHeight: height } = host;
    if (width === 0 || height === 0) return;
    meter?.begin();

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
    labels?.draw(camera, gl.domElement);
    meter?.end();
    return scale;
  };

  const motion = createMotion(() => {
    draw();
    point();
  });

  const positionsOf = ({ nodes }: InfraMap) => new Map(nodes.map(({ id, position }) => [id, position]));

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
    const lines = shown && hovered?.kind === "node" ? tooltipLines(shown, hovered.id) : [];
    const bounds = host.getBoundingClientRect();
    tooltip?.show(lines, (pointer?.x ?? 0) - bounds.left, (pointer?.y ?? 0) - bounds.top);
  };

  const highlight = () => {
    clearHighlight();
    const colour = theme?.palette[theme.roles.highlight ?? ""];
    clearHighlight = shown ? showHighlight(content, highlighted(shown, selection), colour) : () => {};
  };

  return {
    mount(element) {
      gl = new WebGLRenderer({ antialias: false });
      const canvas = gl.domElement;
      canvas.style.cssText = "position:absolute;top:0;left:0;image-rendering:pixelated;user-select:none";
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
      canvas.addEventListener("dblclick", (event) => {
        if (!controls.wasDrag()) emit("doubleClick", pick(event.clientX, event.clientY));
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
      const frame = document.createElement("div");
      frame.style.cssText = "position:relative;width:100%;height:100%;overflow:hidden";
      frame.append(canvas);
      labels = createLabelOverlay(element.ownerDocument, draw);
      element.append(frame, labels.element, resetButton, tooltip.element);
      meter = createMeter({
        document: element.ownerDocument,
        gl,
        camera,
        countLabels: () => labels!.count(canvas),
        redraw: draw,
        visible: options.meter ?? false,
      });
      element.append(meter.element);
      resizeObserver = new ResizeObserver(draw);
      resizeObserver.observe(element);
    },

    update(map, viewState, nextTheme) {
      theme = nextTheme;
      clearHighlight();
      clearHighlight = () => {};
      disposeTree(content);
      content.clear();
      content.add(drawing.build(map, theme, draw));
      scene.background = new Color(theme.background);

      // Positions can be negative once nodes have been kept in place across edits.
      const middle = (starts: number[], ends: number[]) =>
        starts.length ? (Math.min(...starts) + Math.max(...ends)) / 2 : 0;
      const before = centre.clone();
      centre.set(
        middle(map.nodes.map((n) => n.position.x), map.nodes.map((n) => n.position.x + n.size.width)),
        0,
        middle(map.nodes.map((n) => n.position.y), map.nodes.map((n) => n.position.y + n.size.depth)),
      );
      view = viewState.camera;

      const from = shown && positionsOf(shown);
      // A container turning into a block, or back, changes where it stands: it mustn't slide.
      const closed = new Set(shown?.nodes.filter((n) => n.childCount !== undefined).map((n) => n.id));
      for (const node of map.nodes) if (closed.has(node.id) !== (node.childCount !== undefined)) from?.delete(node.id);
      const to = positionsOf(map);
      // An edit leaves most nodes where they were, so the screen shouldn't slide
      // just because the diagram's centre did: pan by the difference.
      const stayed = [...to].some(([id, position]) => {
        const was = from?.get(id);
        return was && was.x === position.x && was.y === position.y;
      });
      if (stayed && !centre.equals(before)) {
        view = { ...view, panX: view.panX + before.x - centre.x, panY: view.panY + before.z - centre.z };
        emit("camera", view);
      }
      shown = map;
      selection = viewState.selection;
      highlight();

      meter?.setMap(map);
      const anchors = labels?.update(map, content, theme);
      const points = new Map<string, Vector3[]>(map.nodes.map(({ id }) => [id, [...(anchors?.get(id) ?? [])]]));
      content.traverse((object) => {
        const ref = object.userData.ref as ElementRef | undefined;
        if (ref?.kind === "node") points.get(ref.id)?.push(object.position);
      });
      if (from) motion.start(from, to, points);
      if (resetButton) {
        const { text, textBackground } = theme;
        Object.assign(resetButton.style, { color: text, background: textBackground, border: `1px solid ${text}` });
      }
      draw();
      point();
    },

    getCamera: () => view,

    async exportPng() {
      await Promise.all([labels?.ready, drawing.settled?.()]);
      // Drawn and copied in one task: the WebGL canvas is cleared once it reaches the screen.
      const scale = draw();
      if (!gl || !labels || !scale) throw new Error("exportPng: the renderer has nothing on screen");
      return exportPng(gl.domElement, scale, labels);
    },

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
      motion.stop();
      shown = undefined;
      resizeObserver?.disconnect();
      clearHighlight();
      meter?.dispose();
      meter = undefined;
      disposeTree(content);
      content.clear();
      tooltip?.element.remove();
      drawing.dispose?.();
      gl?.domElement.parentElement?.remove();
      resetButton?.remove();
      labels?.dispose();
      labels = undefined;
      gl?.dispose();
      gl?.forceContextLoss();
      gl = undefined;
      for (const set of Object.values(listeners)) set.clear();
    },
  };
};
