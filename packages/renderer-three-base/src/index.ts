/**
 * Shared machinery for Three.js renderers: an isometric orthographic camera
 * and its controls, labels, performance meter, moving nodes, render-on-demand, the animation clock, resizing, picking and events. A concrete renderer only
 * says how to draw a Map.
 *
 * Also shared: cables (`cables.ts`) and theme colour roles (`colours.ts`).
 *
 * World axes: Map x → three x, Map y → three z, Map z (elevation) → three y.
 */
import {
  type Backdrop,
  type Camera,
  DEFAULT_CAMERA,
  diagramMiddle,
  type ElementRef,
  type Footprint,
  highlighted,
  type Picked,
  type MarinerMap,
  refit,
  type Renderer,
  type RendererEvents,
  type Theme,
  UNIT_PX,
  unfit,
} from "@mariner/core";
import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  OrthographicCamera,
  PlaneGeometry,
  Points,
  PointsMaterial,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { createClock } from "./clock.ts";
import { basis, createControls, type Grab, groundDrag } from "./controls.ts";
import { exportPng } from "./export.ts";
import { gridDots, gridLines, type GridFrame, reachOf } from "./grid.ts";
import { fadeUnlit, finish, separateFinishes } from "./fade.ts";
import { createHandles } from "./handles.ts";
import { showHighlight } from "./highlight.ts";
import { createLabelOverlay, type LabelStyle } from "./labels.ts";
import { createLineHandles } from "./line-handles.ts";
import { isPlatform } from "./overlaps.ts";
import { createMeter, projector } from "./meter.ts";
import { createMotion } from "./motion.ts";
import { createResolution } from "./resolution.ts";
import { locatePoint, pickPoint, pickRef } from "./picking.ts";
import { createTooltip, tooltipLines } from "./tooltip.ts";

export { primitive } from "./primitives.ts";
export { richText } from "./rich-text.ts";
export {
  arrowScale,
  cable,
  drawnAs,
  edgeRibbon,
  ARROW_LENGTH,
  bodyPath,
  headLength,
  headOn,
  paintedHeads,
  type Head,
  type OuterLook,
  outerLook,
} from "./cables.ts";
export { traffic, type TrafficLook } from "./traffic.ts";
export type { Animate } from "./clock.ts";
export type { LabelStyle } from "./labels.ts";
export { emblem, emblemOf } from "./emblem.ts";
export { isPlatform, platformOverlaps } from "./overlaps.ts";
export { natural, scaled, turned, unturned } from "./turned.ts";
export { boxName, nearest, roleName } from "./colours.ts";
export { equipment } from "./gadgets/equipment.ts";
export { home } from "./gadgets/home.ts";
export { type Brush, type Gadget, type Motion, type Paint, type Point, sharedDrawing } from "./gadgets/brush.ts";
export {
  createIconPainter,
  faceGeometry,
  facePoint,
  type FaceSquare,
  fitted,
  type IconRect,
  type IconStyle,
} from "./icons.ts";
import { faceUpObjects } from "./flip.ts";
import { groundTexture, type GroundTexture, TILE_UNITS } from "./texture.ts";

export interface ThreeDrawing {
  /**
   * Builds the objects for a Map. To make an object pickable, set
   * `userData.ref` (an `ElementRef`) on it or on an ancestor. Geometries and
   * materials in the result are disposed when it is replaced. Nodes are labelled
   * already; `userData.label` (a string) labels any other object.
   * `userData.animate` (an `Animate`) on an object animates it. Call
   * `redraw` if the objects change later, e.g. when an image arrives.
   */
  build(map: MarinerMap, theme: Theme, redraw?: () => void): Object3D;
  /**
   * A style's own footprints. The Map given to `build`, and everything on screen,
   * is then `refit` to them.
   */
  readonly footprint?: Footprint;
  /** How names are set, if not the usual way. */
  readonly labels?: LabelStyle;
  /** Resolves once nothing in the last `build` is still loading. */
  settled?(): Promise<void>;
  /**
   * CSS px per rendered pixel (default 1), rounded to whole device pixels. The
   * canvas is scaled up with no smoothing.
   */
  readonly pixelSize?: number;
  /**
   * Set to draw antialiased at the device's resolution instead, but with no more
   * than this many rendered pixels per CSS px each way. `pixelSize` is ignored.
   * While animation frames come late, fewer are drawn (see `resolution.ts`).
   */
  readonly maxPixelRatio?: number;
  /** Width of the selection outline, in rendered pixels (default 1). */
  readonly highlightWidth?: number;
  /** Replaces the plain `renderer.render(scene, camera)`, e.g. to post-process. */
  render?(renderer: WebGLRenderer, scene: Scene, camera: OrthographicCamera, frame: Frame): void;
  /** Frees whatever `render` allocated. */
  dispose?(): void;
}

export interface Frame {
  readonly theme: Theme;
  /** World units covered by one rendered pixel. */
  readonly unitsPerPixel: number;
  /** A frame of the animation clock: only what `userData.animate` moves has changed. */
  readonly animating: boolean;
}

export interface ThreeRendererOptions {
  /** Whether the performance meter starts shown (default false). `P` toggles it either way. */
  readonly meter?: boolean;
  /**
   * Whether decorative animation runs (default true). It never does when the
   * system asks for reduced motion, or while the diagram is out of sight.
   */
  readonly animate?: boolean;
  /** Whether names are drawn over the diagram (default true). */
  readonly labels?: boolean;
}

const CAMERA_DISTANCE = 1000;

const disposeTree = (root: Object3D) => {
  root.traverse((object) => {
    // Instance buffers and shadow maps belong to their object.
    const owner = object as { isInstancedMesh?: boolean; isLight?: boolean; dispose?(): void };
    if (owner.isInstancedMesh || owner.isLight) owner.dispose?.();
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
    toggle: new Set(),
    doubleClick: new Set(),
    open: new Set(),
    hover: new Set(),
    camera: new Set(),
    move: new Set(),
    resize: new Set(),
    rotate: new Set(),
    lasso: new Set(),
    scale: new Set(),
    connect: new Set(),
    reshape: new Set(),
  };
  scene.add(content);
  // Below the diagram: the grid lies on the ground, under whatever stands on it.
  const gridGroup = new Group();
  gridGroup.position.y = -0.01;
  scene.add(gridGroup);
  // Under the grid: a large ground plane that carries the backdrop's texture, when it has one.
  const GROUND_UNITS = 2000;
  const ground = new Mesh(new PlaneGeometry(GROUND_UNITS, GROUND_UNITS), new MeshBasicMaterial());
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.03;
  ground.visible = false;
  scene.add(ground);
  const showGround = (kind: GroundTexture | undefined) => {
    ground.visible = kind !== undefined;
    if (!kind) return;
    const texture = groundTexture(kind);
    if (ground.material.map === texture) return;
    texture.repeat.set(GROUND_UNITS / TILE_UNITS, GROUND_UNITS / TILE_UNITS);
    ground.material.map = texture;
    ground.material.needsUpdate = true;
  };
  let backdrop: Backdrop | undefined;
  let gridKey = "";

  let view: Camera = DEFAULT_CAMERA;
  let gl: WebGLRenderer | undefined;
  let resizeObserver: ResizeObserver | undefined;
  let resetButton: HTMLButtonElement | undefined;
  let labels: ReturnType<typeof createLabelOverlay> | undefined;
  let meter: ReturnType<typeof createMeter> | undefined;
  let hovered: ElementRef | null = null;
  let theme: Theme | undefined;
  let shown: MarinerMap | undefined;
  /** `shown` as it was given, before any refit. */
  let given: MarinerMap | undefined;

  const emit = <E extends keyof RendererEvents>(event: E, payload: RendererEvents[E]) => {
    for (const listener of listeners[event]) listener(payload);
  };

  const resolution = createResolution();
  /** Set while exporting, which is worth drawing in full however long it takes. */
  let exporting = false;
  /** The most rendered pixels per CSS px wanted of a screen with this device pixel ratio. */
  const fullRatio = (ratio: number) => Math.min(ratio, drawing.maxPixelRatio ?? ratio);

  /** Device pixels per rendered pixel. */
  const scaleFor = (ratio: number) => {
    if (drawing.maxPixelRatio === undefined) return Math.max(1, Math.round((drawing.pixelSize ?? 1) * ratio));
    const full = fullRatio(ratio);
    return Math.max(1, ratio / (exporting ? full : resolution.ratio(full)));
  };

  let unitsPerPixel = 1;
  /** Draws the scene as it stands, on a canvas already sized. */
  const paint = (animating: boolean) => {
    if (drawing.render) drawing.render(gl!, scene, camera, { theme: theme!, unitsPerPixel, animating });
    else gl!.render(scene, camera);
  };

  const clock = createClock(() => {
    const host = gl?.domElement.parentElement;
    if (!host?.clientWidth || !host.clientHeight || !theme) return;
    if (drawing.maxPixelRatio !== undefined) {
      const full = fullRatio(window.devicePixelRatio);
      const before = resolution.ratio(full);
      resolution.frame(performance.now(), full);
      // A new size clears the canvas and needs shadows and labels redrawn: draw everything.
      if (resolution.ratio(full) !== before) return void draw();
    }
    // Only the models move, so the canvas and the labels are left as they are.
    meter?.begin();
    paint(true);
    meter?.end();
  });
  if (options.animate === false) clock.pause("off", true);
  /** Undoes what `mount` subscribed to for the clock's sake. */
  let unwatch = () => {};

  /** Pauses the clock while nobody could, or would want to, see it move. */
  const watch = (element: HTMLElement) => {
    const page = element.ownerDocument;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const motionChanged = () => clock.pause("reduced-motion", reduced.matches);
    const visibilityChanged = () => clock.pause("hidden", page.visibilityState === "hidden");
    const seen = new IntersectionObserver((entries) => clock.pause("off-screen", !entries.at(-1)!.isIntersecting));
    reduced.addEventListener("change", motionChanged);
    page.addEventListener("visibilitychange", visibilityChanged);
    seen.observe(element);
    motionChanged();
    visibilityChanged();
    unwatch = () => {
      reduced.removeEventListener("change", motionChanged);
      page.removeEventListener("visibilitychange", visibilityChanged);
      seen.disconnect();
    };
  };

  /** Returns the device pixels per rendered pixel, or nothing if there is nowhere to draw. */
  /** The grid behind the diagram, rebuilt only when what it shows has changed. */
  const drawGrid = (target: Vector3, halfWidth: number, halfHeight: number, ratio: number) => {
    const spec = backdrop?.grid;
    const frame: GridFrame = {
      pxPerUnit: UNIT_PX * view.zoom,
      centre: { x: target.x, z: target.z },
      reach: reachOf(halfWidth, halfHeight, view),
    };
    const key = JSON.stringify([spec, frame.pxPerUnit, frame.centre, frame.reach, view.yaw, view.pitch, view.roll]);
    if (key === gridKey) return;
    gridKey = key;
    disposeTree(gridGroup);
    gridGroup.clear();
    if (!spec) return;
    // Lattice values are (x, z) pairs; the scene is y up, so each one goes in at height 0.
    const onGround = (flat: number[]) => {
      const out = new Float32Array((flat.length / 2) * 3);
      for (let i = 0; i < flat.length / 2; i++) {
        out[3 * i] = flat[2 * i]!;
        out[3 * i + 2] = flat[2 * i + 1]!;
      }
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new Float32BufferAttribute(out, 3));
      return geometry;
    };
    if (spec.kind === "dot") {
      gridGroup.add(
        new Points(
          onGround(gridDots(spec, frame)),
          new PointsMaterial({ color: spec.colour, size: 2.5 * ratio, sizeAttenuation: false }),
        ),
      );
    } else {
      gridGroup.add(
        new LineSegments(
          onGround(gridLines(spec, frame)),
          new LineBasicMaterial({ color: spec.colour, transparent: true, opacity: 0.35, depthWrite: false }),
        ),
      );
    }
  };

  const draw = (): number | undefined => {
    const host = gl?.domElement.parentElement;
    if (!gl || !host || !theme) return;
    const { clientWidth: width, clientHeight: height } = host;
    if (width === 0 || height === 0) return;
    meter?.begin();

    // Pixel art needs every rendered pixel to cover the same whole number of
    // device pixels. Either way the canvas may overhang its host by part of one.
    const ratio = window.devicePixelRatio;
    const scale = scaleFor(ratio);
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

    const target = new Vector3(centre.x + view.panX, centre.y, centre.z + view.panY);
    const { back, up } = basis(view);
    camera.position.set(back.x, back.y, back.z).multiplyScalar(CAMERA_DISTANCE).add(target);
    camera.up.set(up.x, up.y, up.z);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    drawGrid(target, halfWidth, halfHeight, ratio);

    gl.domElement.style.width = `${cssWidth}px`;
    gl.domElement.style.height = `${cssHeight}px`;
    gl.setSize(columns, rows, false);
    unitsPerPixel = (2 * halfWidth) / columns;
    handles?.place();
    lineHandles?.place();
    paint(false);
    labels?.draw(camera, gl.domElement);
    meter?.end();
    return scale;
  };

  const motion = createMotion(() => {
    draw();
    point();
  });

  const positionsOf = ({ nodes }: MarinerMap) => new Map(nodes.map(({ id, position }) => [id, position]));

  let tooltip: ReturnType<typeof createTooltip> | undefined;
  let selection: ElementRef | null = null;
  let group: readonly string[] | undefined;
  let picked: Picked | undefined;
  let clearHighlight = () => {};
  /** Where the pointer rests over the canvas, in client px. */
  let pointer: { x: number; y: number } | undefined;

  /** Client px as normalised device coordinates of the canvas. */
  const toDevice = (x: number, y: number) => {
    const bounds = gl!.domElement.getBoundingClientRect();
    return new Vector2(((x - bounds.left) / bounds.width) * 2 - 1, 1 - ((y - bounds.top) / bounds.height) * 2);
  };

  const pick = (x: number, y: number): ElementRef | null => {
    const hit = pickRef(content, camera, toDevice(x, y));
    // A cable is too thin to hit: near one counts, unless an object or another cable is under the pointer.
    const node = hit?.kind === "node" ? shown?.nodes.find((n) => n.id === hit.id) : undefined;
    if (hit && (hit.kind === "link" || (node && !isPlatform(shown!, node)))) return hit;
    const near = lineHandles?.lineAt(x, y);
    return near === undefined ? hit : { kind: "link", id: near };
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

  let handles: ReturnType<typeof createHandles> | undefined;
  let lineHandles: ReturnType<typeof createLineHandles> | undefined;
  let editable = false;
  /** Tipped to face up: nothing can be moved from there, so the handles are hidden. */
  let flipped = false;
  const showHandles = () =>
    handles?.show(shown, editable && !flipped && selection?.kind === "node" ? selection.id : undefined);
  const showLines = () => lineHandles?.show(editable ? shown : undefined, selection);
  /** By node id, the scene vectors that go where it goes: its objects and label. */
  let followers = new Map<string, Vector3[]>();
  /** A node shown where it was dropped, until the next Map says where it is. */
  let dropped: { ids: ReadonlySet<string>; dx: number; dy: number } | undefined;

  /** Drags the node under the pointer, with everything inside it. */
  const grab = (x: number, y: number): Grab | undefined => {
    const ref = editable && !flipped && !dropped ? pick(x, y) : null;
    if (ref?.kind !== "node" || !shown) return;
    const map = shown;
    // One of a group takes the rest with it.
    const also = group?.includes(ref.id) ? group.filter((id) => id !== ref.id) : [];
    const ids = new Set([ref.id, ...also]);
    // A container comes before its contents, so one pass finds them all.
    for (const { id, parent } of map.nodes) if (parent !== undefined && ids.has(parent)) ids.add(id);
    let resting: readonly (readonly [Vector3, Vector3])[] | undefined;
    let by = { dx: 0, dy: 0 };
    // A new Map replaces the objects, which ends the drag.
    const place = (dx: number, dy: number) => {
      if (shown !== map) return;
      if (!resting) {
        motion.finish();
        resting = [...ids].flatMap((id) => followers.get(id) ?? []).map((point) => [point, point.clone()]);
      }
      by = { dx, dy };
      // The handles don't travel with the node: they come back once it is put down.
      handles?.show(undefined, undefined);
      lineHandles?.show(undefined, null);
      // Map x, y are three x, z.
      for (const [point, start] of resting) point.set(start.x + dx, start.y, start.z + dy);
      draw();
    };
    return {
      move(screenX, screenY) {
        const ground = groundDrag(view, screenX, screenY);
        place(Math.round(ground.x), Math.round(ground.y));
      },
      drop() {
        if (shown !== map || (by.dx === 0 && by.dy === 0)) return;
        dropped = { ids, ...by };
        emit("move", { id: ref.id, ...by, ...(also.length && { also }) });
      },
      cancel() {
        if (resting) place(0, 0);
        showHandles();
        showLines();
        draw();
      },
    };
  };

  const highlight = () => {
    clearHighlight();
    clearHighlight = () => {};
    if (!shown) return;
    const lit = highlighted(shown, selection, group, picked);
    // A pick fades everything it doesn't name.
    const unfade = picked?.alone ? fadeUnlit(content.children[0]!, lit) : undefined;
    labels?.fade(unfade && lit);
    const colour = theme?.palette[theme.roles.highlight ?? ""];
    const unmark = showHighlight(content, lit, colour, drawing.highlightWidth);
    clearHighlight = () => {
      unmark();
      unfade?.();
    };
  };

  return {
    mount(element) {
      const smooth = drawing.maxPixelRatio !== undefined;
      gl = new WebGLRenderer({ antialias: smooth });
      const canvas = gl.domElement;
      canvas.style.cssText = `position:absolute;top:0;left:0;user-select:none${smooth ? "" : ";image-rendering:pixelated"}`;
      const controls = createControls({
        canvas,
        grab,
        pivot(x, y) {
          const hit = pickPoint(content, camera, toDevice(x, y));
          return hit && { x: hit.x - centre.x, y: hit.y - centre.y, z: hit.z - centre.z };
        },
        focus() {
          if (!shown || !selection) return;
          const { kind, id } = selection;
          const node = kind === "node" ? shown.nodes.find((n) => n.id === id) : undefined;
          const path = kind === "link" ? shown.links.find((l) => l.id === id)?.path : undefined;
          // Map x, y, z are three x, z, y.
          const at = node
            ? {
                x: node.position.x + node.size.width / 2,
                y: node.position.z + node.size.height / 2,
                z: node.position.y + node.size.depth / 2,
              }
            : path && { x: path[path.length >> 1]!.x, y: path[path.length >> 1]!.z, z: path[path.length >> 1]!.y };
          return at && { x: at.x - centre.x, y: at.y - centre.y, z: at.z - centre.z };
        },
        getCamera: () => view,
        lasso(from, to) {
          if (!shown) return;
          const [a, b] = [toDevice(from.x, from.y), toDevice(to.x, to.y)];
          const [left, right] = [Math.min(a.x, b.x), Math.max(a.x, b.x)];
          const [bottom, top] = [Math.min(a.y, b.y), Math.max(a.y, b.y)];
          const project = projector(camera);
          // A node is picked when its middle is in the box.
          const inside = shown.nodes.filter(({ position: p, size }) => {
            const c = project(p.x + size.width / 2, p.y + size.depth / 2, p.z + size.height / 2);
            return c.x >= left && c.x <= right && c.y >= bottom && c.y <= top;
          });
          emit(
            "lasso",
            inside.map((n) => n.id),
          );
        },
        onChange(next) {
          view = next;
          draw();
          point();
          emit("camera", next);
        },
      });
      canvas.addEventListener("click", (event) => {
        if (!controls.wasDrag())
          emit(event.metaKey || event.ctrlKey ? "toggle" : "click", pick(event.clientX, event.clientY));
      });
      canvas.addEventListener("dblclick", (event) => {
        if (!controls.wasDrag()) emit("doubleClick", pick(event.clientX, event.clientY));
      });
      canvas.addEventListener("pointermove", (event) => {
        // The tooltip gets out of the way of a drag.
        pointer = controls.isDragging() ? undefined : { x: event.clientX, y: event.clientY };
        point();
        if (pointer) lineHandles?.hover(pointer.x, pointer.y, hovered);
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
      labels = createLabelOverlay(element.ownerDocument, draw, drawing.labels, (name) => emit("open", name));
      if (options.labels === false) labels.element.style.display = "none";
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
      handles = createHandles({
        document: element.ownerDocument,
        camera,
        scene,
        size: () => ({ width: canvas.clientWidth, height: canvas.clientHeight }),
        redraw: draw,
        resize: (resize) => emit("resize", resize),
        turn: (turn) => emit("rotate", turn),
        scale: (scale) => emit("scale", scale),
      });
      // Over the labels, under the other controls.
      labels.element.after(handles.element);
      lineHandles = createLineHandles({
        document: element.ownerDocument,
        camera,
        size: () => ({ width: parseFloat(canvas.style.width), height: parseFloat(canvas.style.height) }),
        origin: () => canvas.getBoundingClientRect(),
        locate: (x, y) => (shown ? locatePoint(content, camera, toDevice(x, y)) : undefined),
        connect: (link) => emit("connect", link),
        reshape: (shape) => emit("reshape", given && shown && drawing.footprint ? unfit(shape, given, shown) : shape),
      });
      // Ahead of the size and turn buttons, which therefore lie over it.
      labels.element.after(lineHandles.element);
      resizeObserver = new ResizeObserver(draw);
      resizeObserver.observe(element);
      watch(element);
    },

    update(next, viewState, nextTheme) {
      given = next;
      flipped = viewState.flipped === true;
      const map = drawing.footprint ? refit(next, drawing.footprint) : next;
      theme = nextTheme;
      clearHighlight();
      clearHighlight = () => {};
      disposeTree(content);
      content.clear();
      const drawn = separateFinishes(map);
      const built = drawing.build(drawn.map, theme, draw);
      if (viewState.flipped) faceUpObjects(built, drawn.map);
      content.add(built);
      // What was built is one group of the nodes' and lines' objects.
      finish(content.children[0]!, drawn.finishes, theme);
      backdrop = viewState.backdrop;
      scene.background = new Color(backdrop?.colour ?? theme.background);
      showGround(backdrop?.texture);

      // Positions can be negative once nodes have been kept in place across edits.
      const before = centre.clone();
      const middle = diagramMiddle(map.nodes);
      centre.set(middle.x, 0, middle.y);
      // A camera other than the one on screen has just been chosen: leave it as it is.
      const chosen = viewState.camera !== view;
      view = viewState.camera;

      const from = shown && positionsOf(shown);
      // A container turning into a block, or back, changes where it stands: it mustn't slide.
      const closed = new Set(shown?.nodes.filter((n) => n.childCount !== undefined).map((n) => n.id));
      for (const node of map.nodes) if (closed.has(node.id) !== (node.childCount !== undefined)) from?.delete(node.id);
      // A dropped node is already where the pointer left it: slide from there.
      for (const id of dropped?.ids ?? []) {
        const was = from?.get(id);
        if (was) from!.set(id, { ...was, x: was.x + dropped!.dx, y: was.y + dropped!.dy });
      }
      dropped = undefined;
      const to = positionsOf(map);
      // An edit leaves most nodes where they were, so the screen shouldn't slide
      // just because the diagram's centre did: pan by the difference.
      // So does moving everything by the same amount, as dragging the outermost platform does.
      const moved = [...to].flatMap(([id, position]) => {
        const was = from?.get(id);
        return was ? [{ x: position.x - was.x, y: position.y - was.y }] : [];
      });
      const stayed =
        moved.some(({ x, y }) => x === 0 && y === 0) ||
        (moved.length > 1 && moved.every(({ x, y }) => x === moved[0]!.x && y === moved[0]!.y));
      if (!chosen && stayed && !centre.equals(before)) {
        view = { ...view, panX: view.panX + before.x - centre.x, panY: view.panY + before.z - centre.z };
        emit("camera", view);
      }
      shown = map;
      selection = viewState.selection;
      group = viewState.group;
      picked = viewState;
      showHandles();
      showLines();

      // As given, so that its parse and layout timings are still known.
      meter?.setMap(given);
      const anchors = labels?.update(map, content, theme);
      // After the labels, which a pick fades too.
      highlight();
      const points = new Map<string, Vector3[]>(map.nodes.map(({ id }) => [id, [...(anchors?.get(id) ?? [])]]));
      content.traverse((object) => {
        const ref = object.userData.ref as ElementRef | undefined;
        if (ref?.kind === "node") points.get(ref.id)?.push(object.position);
      });
      followers = points;
      if (from) motion.start(from, to, points);
      clock.show(content);
      if (resetButton) {
        const { text, textBackground } = theme;
        Object.assign(resetButton.style, { color: text, background: textBackground, border: `1px solid ${text}` });
      }
      draw();
      point();
    },

    getCamera: () => view,

    setEditable(next) {
      editable = next;
      showHandles();
      showLines();
    },

    async exportPng() {
      await Promise.all([labels?.ready, drawing.settled?.()]);
      // Where things are heading, not part-way there: in a hidden tab they would never arrive.
      motion.finish();
      // Drawn and copied in one task: the WebGL canvas is cleared once it reaches the screen.
      exporting = true;
      const scale = draw();
      exporting = false;
      if (!gl || !labels || !scale) throw new Error("exportPng: the renderer has nothing on screen");
      return exportPng(gl.domElement, scale, options.labels === false ? undefined : labels);
    },

    setCamera(next) {
      view = next;
      draw();
      point();
    },

    locate(x, y) {
      if (!gl || !shown) return undefined;
      const at = locatePoint(content, camera, toDevice(x, y));
      // A connection under the press counts as the press's target, as a click on it does.
      const near = pick(x, y);
      return at && near?.kind === "link" ? { ...at, link: near.id } : at;
    },

    project(x, y) {
      if (!gl || !shown) return undefined;
      // The inverse of `toDevice`: map x, y lie on the ground, three x, 0, z.
      const point = new Vector3(x, 0, y).project(camera);
      const bounds = gl.domElement.getBoundingClientRect();
      return {
        x: bounds.left + ((point.x + 1) / 2) * bounds.width,
        y: bounds.top + ((1 - point.y) / 2) * bounds.height,
      };
    },

    setSelection(next, together, how) {
      selection = next;
      group = together;
      picked = how;
      highlight();
      showHandles();
      showLines();
      draw();
    },

    on(event, listener) {
      listeners[event].add(listener);
      return () => void listeners[event].delete(listener);
    },

    dispose() {
      motion.stop();
      clock.stop();
      unwatch();
      shown = undefined;
      dropped = undefined;
      resizeObserver?.disconnect();
      clearHighlight();
      handles?.dispose();
      lineHandles?.dispose();
      lineHandles = undefined;
      handles = undefined;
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
