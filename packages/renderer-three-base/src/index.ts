/**
 * Shared machinery for Three.js renderers: an isometric orthographic camera
 * and its controls, labels, flat text, performance meter, moving nodes, render-on-demand, the animation clock, resizing, picking and events. A concrete renderer only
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
  FOCUS_ZOOM,
  type Footprint,
  highlighted,
  type Picked,
  type PictureOptions,
  type MapLink,
  type MarinerMap,
  refit,
  registryRevision,
  type Renderer,
  type RendererEvents,
  type Theme,
  UNIT_PX,
  unfit,
} from "@mariner/core";
import {
  Box3,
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
import { basis, createControls, type Grab, groundDrag, onScreen, panBy } from "./controls.ts";
import { around, exportPicture, inkedPart, pictureFrame, pictureSize, type Size, TOO_LARGE } from "./export.ts";
import { gridDots, gridLines, type GridFrame, reachOf } from "./grid.ts";
import { FADED, fadeUnlit, finish, separateFinishes } from "./fade.ts";
import { createHandles } from "./handles.ts";
import { showHighlight } from "./highlight.ts";
import { type Box, createLabelOverlay, type LabelStyle, type Placed } from "./labels.ts";
import { createLineHandles } from "./line-handles.ts";
import { isPlatform } from "./overlaps.ts";
import { createMeter, projector } from "./meter.ts";
import { createMotion } from "./motion.ts";
import { createResolution } from "./resolution.ts";
import { locatePoint, pickPoint, pickRef } from "./picking.ts";
import { thicken } from "./thicken.ts";
import { createWords, WORDS_LAYER } from "./words.ts";
import { createTooltip, tooltipLines } from "./tooltip.ts";

export { flatParts, primitive } from "./primitives.ts";
export { pictureSize, type Size } from "./export.ts";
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
export { WORDS_LAYER } from "./words.ts";
export type { LabelStyle } from "./labels.ts";
export { emblem, emblemOf } from "./emblem.ts";
export { isPlatform, isWords, platformOverlaps } from "./overlaps.ts";
export { createRecall, type Recall } from "./recall.ts";
export { platformSlab } from "./slab.ts";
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
   * materials in the result are disposed when it is replaced, but for those its replacement has too. Nodes are labelled
   * already, and flat text (`isWords`) is drawn already; `userData.label` (a string) labels any other object.
   * `userData.animate` (an `Animate`) on an object animates it. An SVG leaves out a mesh with `userData.glow`, which
   * fades out across a face, and reads a material with `userData.shell` as back faces pushed out along their
   * normals by its `width` uniform, in its `colour` one. Call
   * `redraw` if the objects change later, e.g. when an image arrives.
   */
  build(map: MarinerMap, theme: Theme, redraw?: () => void): Object3D;
  /** Draws one Link as `build` does, to replace it when only its live values have changed. Nothing else may show those. */
  link(link: MapLink, theme: Theme): Object3D;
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
  /**
   * Canvas px across a rendered one. Above 1 when flat text is over large pixels: the canvas is then in device
   * pixels, and `render` is to draw the rest on it that much larger.
   */
  readonly magnified: number;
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

/** Frees all that `root` is drawn with, but for what `kept` is drawn with too. */
const disposeTree = (root: Object3D, kept?: Object3D) => {
  const shared = new Set<unknown>();
  kept?.traverse((object) => {
    const { geometry, material } = object as Mesh;
    for (const one of [geometry, material].flat()) shared.add(one);
  });
  root.traverse((object) => {
    // Instance buffers and shadow maps belong to their object.
    const owner = object as { isInstancedMesh?: boolean; isLight?: boolean; dispose?(): void };
    if (owner.isInstancedMesh || owner.isLight) owner.dispose?.();
    const { geometry, material } = object as { geometry?: { dispose(): void }; material?: unknown };
    for (const one of [geometry, material].flat())
      if (!shared.has(one)) (one as { dispose?(): void } | undefined)?.dispose?.();
  });
};

export const createThreeRenderer = (drawing: ThreeDrawing, options: ThreeRendererOptions = {}): Renderer => {
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, CAMERA_DISTANCE * 4);
  camera.layers.enable(WORDS_LAYER);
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
  let home: Camera = DEFAULT_CAMERA;
  let gl: WebGLRenderer | undefined;
  let resizeObserver: ResizeObserver | undefined;
  let resetButton: HTMLButtonElement | undefined;
  let labels: ReturnType<typeof createLabelOverlay> | undefined;
  let words: ReturnType<typeof createWords> | undefined;
  let meter: ReturnType<typeof createMeter> | undefined;
  let hovered: ElementRef | null = null;
  let theme: Theme | undefined;
  let shown: MarinerMap | undefined;
  /** `shown` as it was given, before any refit. */
  let given: MarinerMap | undefined;

  /** All that the scene was built from, and by id what each Link was drawn with that may change without it. */
  let builtFrom: { readonly key: string; readonly theme: Theme; readonly links: Map<string, string> } | undefined;
  /** Set once a drag has left things out of place: the next Map is then built, whatever it says. */
  let disturbed = false;

  const emit = <E extends keyof RendererEvents>(event: E, payload: RendererEvents[E]) => {
    for (const listener of listeners[event]) listener(payload);
  };

  /** Not a pixel look, whose pixels are to be seen. */
  const smooth = drawing.maxPixelRatio !== undefined;
  const resolution = createResolution();
  /** Set while exporting, which is worth drawing in full however long it takes. */
  let exporting = false;
  /** The most rendered pixels per CSS px wanted of a screen with this device pixel ratio. */
  const fullRatio = (ratio: number) => Math.min(ratio, drawing.maxPixelRatio ?? ratio);

  /** Device pixels per rendered pixel. */
  const scaleFor = (ratio: number) => {
    if (!smooth) return Math.max(1, Math.round((drawing.pixelSize ?? 1) * ratio));
    const full = fullRatio(ratio);
    return Math.max(1, ratio / (exporting ? full : resolution.ratio(full)));
  };

  let unitsPerPixel = 1;
  let magnified = 1;
  /** Draws the scene as it stands, on a canvas already sized. */
  const paint = (animating: boolean) => {
    if (drawing.render) drawing.render(gl!, scene, camera, { theme: theme!, unitsPerPixel, magnified, animating });
    else gl!.render(scene, camera);
  };

  const clock = createClock(() => {
    const host = gl?.domElement.parentElement;
    if (!host?.clientWidth || !host.clientHeight || !theme) return;
    if (smooth) {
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

  /** The grid behind the diagram, rebuilt only when what it shows has changed. */
  const drawGrid = (seen: Camera, target: Vector3, halfWidth: number, halfHeight: number, ratio: number) => {
    const spec = backdrop?.grid;
    const frame: GridFrame = {
      pxPerUnit: UNIT_PX * seen.zoom,
      centre: { x: target.x, z: target.z },
      reach: reachOf(halfWidth, halfHeight, seen),
    };
    const key = JSON.stringify([spec, frame.pxPerUnit, frame.centre, frame.reach, seen.yaw, seen.pitch, seen.roll]);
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

  /** Points the camera as `seen` says, over a canvas of this many CSS px. Returns the spot on the ground in its middle. */
  const aim = (seen: Camera, width: number, height: number) => {
    const halfWidth = width / (2 * UNIT_PX * seen.zoom);
    const halfHeight = height / (2 * UNIT_PX * seen.zoom);
    camera.left = -halfWidth;
    camera.right = halfWidth;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();

    const target = new Vector3(centre.x + seen.panX, centre.y, centre.z + seen.panY);
    const { back, up } = basis(seen);
    camera.position.set(back.x, back.y, back.z).multiplyScalar(CAMERA_DISTANCE).add(target);
    camera.up.set(up.x, up.y, up.z);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    return target;
  };

  /**
   * Readies the canvas, the camera and the grid to paint a view of `width` by `height` CSS px, with
   * `scale` device pixels to a rendered one. Returns the canvas's size in CSS px, and the device pixels to
   * one of its own.
   */
  const expose = (seen: Camera, width: number, height: number, ratio: number, scale: number) => {
    // Pixel art needs every rendered pixel to cover the same whole number of
    // device pixels. Either way the canvas may overhang its host by part of one.
    const columns = Math.ceil((width * ratio) / scale);
    const rows = Math.ceil((height * ratio) / scale);
    const cssWidth = (columns * scale) / ratio;
    const cssHeight = (rows * scale) / ratio;

    const target = aim(seen, cssWidth, cssHeight);
    drawGrid(seen, target, camera.right, camera.top, window.devicePixelRatio);
    // Words can't be read in large pixels.
    magnified = !smooth && words?.any() ? scale : 1;
    gl!.setSize(columns * magnified, rows * magnified, false);
    words?.paint(camera, (seen.zoom * ratio * magnified) / scale);
    unitsPerPixel = (2 * camera.right) / columns;
    return { width: cssWidth, height: cssHeight, pixel: scale / magnified };
  };

  /** Returns the device pixels to one of the canvas's, or nothing if there is nowhere to draw. */
  const draw = (): number | undefined => {
    const host = gl?.domElement.parentElement;
    if (!gl || !host || !theme) return;
    const { clientWidth: width, clientHeight: height } = host;
    if (width === 0 || height === 0) return;
    meter?.begin();
    const scale = scaleFor(window.devicePixelRatio);
    const canvas = expose(view, width, height, window.devicePixelRatio, scale);
    gl.domElement.style.width = `${canvas.width}px`;
    gl.domElement.style.height = `${canvas.height}px`;
    handles?.place();
    lineHandles?.place();
    paint(false);
    labels?.draw(camera, gl.domElement);
    meter?.end();
    return canvas.pixel;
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
  /** Clears the selection on Escape; set on mount, removed on dispose. */
  let onEscape: ((event: KeyboardEvent) => void) | undefined;
  /** Where the pointer rests over the canvas, in client px. */
  let pointer: { x: number; y: number } | undefined;
  /** The same for labels, which also counts over a label's link, where the canvas has no pointer. */
  let overLabels: { x: number; y: number } | undefined;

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

  /**
   * The link a click on this follows, if it is text that leads somewhere. Where it can be edited a first click only
   * selects it, or it couldn't be selected without leaving.
   */
  const linkAt = (ref: ElementRef | null) => {
    if (ref?.kind !== "node") return;
    const alone = selection?.kind === "node" && selection.id === ref.id;
    return editable && !alone ? undefined : words?.linkOf(ref.id);
  };

  const raiseLabel = () => {
    if (!gl) return;
    const bounds = gl.domElement.getBoundingClientRect();
    const at = overLabels && { x: overLabels.x - bounds.left, y: overLabels.y - bounds.top };
    labels?.raise(at, hovered, selection);
  };

  /** Call when the pointer, the camera, the Map or the selection changes: any of them changes what a click there does. */
  const point = () => {
    const host = gl?.domElement.parentElement;
    if (!host) return;
    hover(pointer ? pick(pointer.x, pointer.y) : null);
    const node = hovered?.kind === "node" ? hovered.id : undefined;
    // Flat text says it all itself, unless some of it is cut off.
    const lines = shown && node !== undefined && words?.isCut(node) !== false ? tooltipLines(shown, node) : [];
    gl!.domElement.style.cursor = linkAt(hovered) ? "pointer" : "";
    const bounds = host.getBoundingClientRect();
    tooltip?.show(lines, (pointer?.x ?? 0) - bounds.left, (pointer?.y ?? 0) - bounds.top);
    raiseLabel();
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
      disturbed = true;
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
    // A plain selection reaches the whole chain when asked; a pick keeps to its own highlight.
    const lit = highlighted(shown, selection, group, {
      ...picked,
      chain: !picked?.alone && picked?.dimReach === "chain",
    });
    // A pick fades everything it doesn't name, and so does a plain selection unless dimming is off.
    const dim = picked?.alone || (picked?.dimming !== false && (selection !== null || !!group?.length));
    // A pick fades to FADED, whatever its opacity. A plain selection fades to its opacity, or FADED when none is set.
    const fadeTo =
      picked?.alone || picked?.dimOpacity === undefined ? FADED : Math.min(1, Math.max(0, picked.dimOpacity));
    const unfade = dim ? fadeUnlit(content.children[0]!, lit, fadeTo) : undefined;
    labels?.fade(unfade && lit, fadeTo);
    const colour = theme?.palette[theme.roles.highlight ?? ""];
    const unmark = showHighlight(content, lit, colour, drawing.highlightWidth);
    clearHighlight = () => {
      unmark();
      unfade?.();
    };
  };

  const pictureLimit = () => {
    const context = gl?.getContext();
    // One that is lost can't say.
    if (!context || context.isContextLost()) return Infinity;
    return Math.min(
      context.getParameter(context.MAX_RENDERBUFFER_SIZE) as number,
      ...(context.getParameter(context.MAX_VIEWPORT_DIMS) as Int32Array),
    );
  };

  const placeLabels = (width: number, height: number, ratio: number, steady: boolean): Placed[] =>
    options.labels === false ? [] : labels!.place(camera, width, height, ratio, steady);

  /**
   * Everything, from the angle `view` has: the camera that fits it into a view of this size, the part of
   * that view it takes up, and where its labels go. Nothing if nothing is drawn. Leaves the canvas
   * changed.
   */
  const wholeView = (size: Size, pixel: number) => {
    const bounds = new Box3().setFromObject(content);
    if (bounds.isEmpty()) return;
    // A first view, sure to have all of it: the corners of the box it fits in.
    const { min, max } = bounds;
    const corners = [min.x, max.x].flatMap((x) =>
      [min.y, max.y].flatMap((y) =>
        [min.z, max.z].map((z) => {
          const at = onScreen(view, { x: x - centre.x, y, z: z - centre.z });
          return { left: at.x * UNIT_PX, top: -at.y * UNIT_PX, width: 0, height: 0 };
        }),
      ),
    );
    const rough = around(corners);
    const fit = ({ width, height }: Box) => Math.min(size.width / width, size.height / height);
    // A tiny diagram isn't enlarged until its Labels look minute beside it.
    const zoom = Math.min(FOCUS_ZOOM, 0.95 * fit(rough));
    const middle = { x: (rough.left + rough.width / 2) * zoom, y: (rough.top + rough.height / 2) * zoom };
    const first = panBy({ ...view, zoom }, -middle.x, -middle.y);

    // Then what is really drawn there, shadows and all, on a colour that nothing is.
    const { background } = scene;
    const grounded = ground.visible;
    let canvas: ReturnType<typeof expose>;
    let inked: Box | undefined;
    try {
      gridGroup.visible = ground.visible = false;
      scene.background = new Color("#fd02fe");
      canvas = expose(first, size.width, size.height, 1, pixel);
      paint(false);
      inked = inkedPart(gl!.domElement);
    } finally {
      gridGroup.visible = true;
      ground.visible = grounded;
      scene.background = background;
    }
    if (!inked) return;
    /** From the middle of the view, at zoom 1. */
    const drawn: Box = {
      left: (inked.left * canvas.pixel - canvas.width / 2) / zoom,
      top: (inked.top * canvas.pixel - canvas.height / 2) / zoom,
      width: (inked.width * canvas.pixel) / zoom,
      height: (inked.height * canvas.pixel) / zoom,
    };

    // Labels stay the same size at any zoom, and stick out: out a little at a time until they fit too.
    const largest = Math.min(FOCUS_ZOOM, fit(drawn));
    let seen: Camera = { ...first, zoom: largest };
    for (let tries = 0; ; tries++) {
      aim(seen, size.width, size.height);
      // At whole CSS px, so that they go to the same places at any scale.
      const placed = placeLabels(size.width, size.height, 1, false);
      const everything = around([
        {
          left: drawn.left * seen.zoom + size.width / 2,
          top: drawn.top * seen.zoom + size.height / 2,
          width: drawn.width * seen.zoom,
          height: drawn.height * seen.zoom,
        },
        ...placed.filter(({ spot }) => spot !== undefined).map(({ box }) => box),
      ]);
      const frame = pictureFrame(size, everything, pixel);
      const spare = fit(frame);
      // Labels wider than the view never fit: the picture is then larger than it.
      if (spare >= 1 || tries === 20 || seen.zoom < largest / 8) return { seen, frame, placed };
      seen = { ...seen, zoom: seen.zoom * spare };
    }
  };

  /**
   * The last whole view, and what it was of. Animated parts stick out more or less from one moment to the
   * next, and a file is to be the size its preview was.
   */
  let measured: { of: readonly unknown[]; whole: ReturnType<typeof wholeView> } | undefined;
  const wholeViewOnce = (size: Size, pixel: number) => {
    const of = [content.children[0], view, size.width, size.height, pixel];
    if (!measured || of.some((part, i) => part !== measured!.of[i])) measured = { of, whole: wholeView(size, pixel) };
    return measured.whole;
  };

  /** Paints Labels where they were placed, for a picture of this part of the view. */
  const labelPainter =
    ({ left, top }: Box, placed: Placed[]) =>
    (onto: CanvasRenderingContext2D) => {
      onto.translate(-left, -top);
      if (options.labels !== false) labels!.paint(onto, placed);
    };

  /** What `seen` shows in a view the size of `frame`, as vector shapes. Leaves the ground hidden and the camera moved. */
  const takeShapes = (
    svg: typeof import("./svg.ts"),
    seen: Camera,
    frame: Box,
    placed: Placed[] | undefined,
    signal: AbortSignal | undefined,
  ): Promise<Blob> => {
    // A texture isn't shapes: an SVG has the colour alone.
    ground.visible = false;
    const { width, height } = frame;
    const screen = window.devicePixelRatio;
    drawGrid(seen, aim(seen, width, height), camera.right, camera.top, screen);
    const paintLabels = labelPainter(frame, placed ?? placeLabels(width, height, 1, true));
    const shot = { gl: gl!, scene, content, backdrop: gridGroup, camera, width, height, limit: pictureLimit() };
    return svg.exportSvg({ ...shot, density: fullRatio(screen), paint: () => paint(false) }, paintLabels, signal);
  };

  /** Call with nothing moving. All in one task, at the end of which the screen is as it was: none of this is seen. */
  const takePicture = (picture: PictureOptions, svg?: typeof import("./svg.ts")): Promise<Blob> => {
    const { area, format } = picture;
    const ratio = svg ? 1 : picture.scale;
    const { clientWidth: width = 0, clientHeight: height = 0 } = gl?.domElement.parentElement ?? {};
    if (!gl || !labels || !theme || !width || !height) throw new Error("exportPng: the renderer has nothing on screen");
    /** Image px of a rendered one: whole pixels in pixel art, and otherwise every px drawn, however many. */
    const pixelOf = (at: number) => (smooth ? 1 : scaleFor(at));
    const grounded = ground.visible;
    let restore = () => {};
    try {
      clearHighlight();
      clearHighlight = () => {};
      labels.fade(undefined);
      const whole = area === "whole" ? wholeViewOnce({ width, height }, pixelOf(1)) : undefined;
      const frame = whole?.frame ?? pictureFrame({ width, height });
      if (!svg && pictureSize(frame, ratio, pictureLimit(), format).tooLarge) throw new Error(TOO_LARGE);
      // The picture's middle goes in the middle of a canvas of its size.
      const seen = whole
        ? panBy(whole.seen, width / 2 - (frame.left + frame.width / 2), height / 2 - (frame.top + frame.height / 2))
        : view;
      if (svg && smooth) return takeShapes(svg, seen, frame, whole?.placed, picture.signal);
      const pixel = pixelOf(ratio);
      const screen = window.devicePixelRatio;
      const onScreenDensity = smooth ? fullRatio(screen) : screen / scaleFor(screen);
      // An SVG has them as text.
      if (svg) words?.show("nothing");
      const canvas = expose(seen, frame.width, frame.height, ratio, pixel);
      // A browser short of memory gives a smaller canvas than it was asked for.
      const context = gl.getContext();
      if (context.drawingBufferWidth < gl.domElement.width || context.drawingBufferHeight < gl.domElement.height)
        throw new Error(TOO_LARGE);
      restore = thicken(scene, ratio / pixel / onScreenDensity);
      paint(false);
      if (context.isContextLost()) throw new Error(TOO_LARGE);
      const paintLabels = labelPainter(frame, whole?.placed ?? placeLabels(canvas.width, canvas.height, ratio, true));
      if (svg)
        return svg.exportSvg(
          {
            canvas: gl.domElement,
            width: frame.width,
            height: frame.height,
            pixel,
            content,
            camera,
            cover() {
              words?.show("solid");
              paint(false);
            },
          },
          paintLabels,
          picture.signal,
        );
      return exportPicture(gl.domElement, frame, ratio, canvas.pixel, paintLabels, picture);
    } finally {
      restore();
      words?.show("words");
      ground.visible = grounded;
      highlight();
      draw();
    }
  };

  return {
    mount(element) {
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
        getHome: () => home,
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
        if (controls.wasDrag()) return;
        const ref = pick(event.clientX, event.clientY);
        if (event.metaKey || event.ctrlKey) return emit("toggle", ref);
        // Before it is selected, which changes the answer and may bring a new Map.
        const link = linkAt(ref);
        emit("click", ref);
        link?.click();
      });
      // Escape clears the selection as a click on empty ground does.
      // Not while typing in a field, where Escape keeps its own meaning.
      onEscape = (event: KeyboardEvent) => {
        const target = event.target as HTMLElement | null;
        const typing = target?.matches?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])');
        if (event.key === "Escape" && !typing) emit("click", null);
      };
      window.addEventListener("keydown", onEscape);
      canvas.addEventListener("dblclick", (event) => {
        if (!controls.wasDrag()) emit("doubleClick", pick(event.clientX, event.clientY));
      });
      // The tooltip gets out of the way of a drag.
      const resting = ({ clientX, clientY }: PointerEvent) =>
        controls.isDragging() ? undefined : { x: clientX, y: clientY };
      canvas.addEventListener("pointermove", (event) => {
        pointer = overLabels = resting(event);
        point();
        if (pointer) lineHandles?.hover(pointer.x, pointer.y, hovered);
      });
      tooltip = createTooltip(element.ownerDocument);
      resetButton = controls.resetButton;
      if (getComputedStyle(element).position === "static") element.style.position = "relative";
      const frame = document.createElement("div");
      frame.style.cssText = "position:relative;width:100%;height:100%;overflow:hidden";
      frame.append(canvas);
      words = createWords(
        element.ownerDocument,
        drawing.labels,
        (name) => emit("open", name),
        options.labels !== false,
      );
      const fontLoaded = () => {
        words?.outdate();
        draw();
      };
      labels = createLabelOverlay(element.ownerDocument, fontLoaded, drawing.labels, (name) => emit("open", name));
      if (options.labels === false) labels.element.style.display = "none";
      element.append(words.element, frame, labels.element, resetButton, tooltip.element);
      // A label's link takes the pointer from the canvas: going between the two is not leaving.
      const overlay = labels.element;
      overlay.addEventListener("pointermove", (event) => {
        overLabels = resting(event);
        raiseLabel();
      });
      const left = ({ relatedTarget }: PointerEvent) => {
        const to = relatedTarget as globalThis.Node | null;
        if (canvas.contains(to) || overlay.contains(to)) return;
        pointer = overLabels = undefined;
        point();
      };
      canvas.addEventListener("pointerleave", left);
      overlay.addEventListener("pointerleave", left);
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
      const drawn = separateFinishes(map);
      const ground = viewState.backdrop?.colour ?? theme.background;
      const key = JSON.stringify([
        map.header,
        map.nodes.map(({ live: _live, stale: _stale, ...node }) => node),
        map.links.map(({ live: _live, bandwidth: _bandwidth, ...link }) => link),
        [flipped, ground, viewState.backdrop?.texture, registryRevision()],
      ]);
      const valuesOf = ({ live, bandwidth }: MapLink) => JSON.stringify([live, bandwidth]);
      /** What was on screen, freed only once the new is drawn: until then the GPU's programs are shared by both. */
      const replaced: Object3D[] = [];
      if (builtFrom?.key === key && builtFrom.theme === theme && !disturbed && !motion.moving()) {
        const built = content.children[0]!;
        const { links } = builtFrom;
        const changed = new Map(
          drawn.map.links.filter((link) => links.get(link.id) !== valuesOf(link)).map((link) => [link.id, link]),
        );
        for (const was of [...built.children]) {
          const ref = was.userData.ref as ElementRef | undefined;
          const link = ref?.kind === "link" ? changed.get(ref.id) : undefined;
          if (!link) continue;
          const now = drawing.link(link, theme);
          // Links are raised over the names on Platforms.
          now.position.copy(was.position);
          // In its place among the others, as crowded Labels go by that order.
          const at = built.children.indexOf(was);
          built.remove(was);
          built.add(now);
          built.children.splice(at, 0, built.children.pop()!);
          finish([now], drawn.finishes, theme);
          links.set(link.id, valuesOf(link));
          replaced.push(was);
        }
        if (changed.size) measured = undefined;
      } else {
        const built = drawing.build(drawn.map, theme, draw);
        if (flipped) faceUpObjects(built, drawn.map);
        words?.add(drawn.map, built, theme, {
          colour: new Color(ground),
          picture: viewState.backdrop?.texture && groundTexture(viewState.backdrop.texture).image,
          flipped,
        });
        replaced.push(...content.children);
        content.clear();
        // One group of the nodes' and lines' objects.
        content.add(built);
        finish(built.children, drawn.finishes, theme);
        builtFrom = { key, theme, links: new Map(map.links.map((link) => [link.id, valuesOf(link)])) };
        disturbed = false;
      }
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
      home = viewState.home ?? DEFAULT_CAMERA;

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
      if (replaced.length) disposeTree(new Group().add(...replaced), content);
      point();
    },

    getCamera: () => view,

    setEditable(next) {
      editable = next;
      showHandles();
      showLines();
    },

    async exportPng(picture) {
      const [svg] = await Promise.all([
        picture?.format === "svg" ? import("./svg.ts") : undefined,
        drawing.settled?.(),
      ]);
      picture?.signal?.throwIfAborted();
      // Where things are heading, not part-way there: in a hidden tab they would never arrive.
      motion.finish();
      // Drawn and copied in one task: the WebGL canvas is cleared once it reaches the screen.
      if (picture) return takePicture(picture, svg);
      exporting = true;
      const scale = draw();
      exporting = false;
      if (!gl || !labels || !scale) throw new Error("exportPng: the renderer has nothing on screen");
      const { clientWidth: width, clientHeight: height } = gl.domElement.parentElement!;
      return exportPicture(
        gl.domElement,
        { width, height },
        window.devicePixelRatio,
        scale,
        options.labels === false ? undefined : labels.paint,
      );
    },

    pictureLimit,

    setCamera(next, nextHome) {
      view = next;
      home = nextHome ?? home;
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
      point();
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
      builtFrom = undefined;
      dropped = undefined;
      resizeObserver?.disconnect();
      clearHighlight();
      if (onEscape) window.removeEventListener("keydown", onEscape);
      onEscape = undefined;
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
      words?.dispose();
      words = undefined;
      gl?.dispose();
      gl?.forceContextLoss();
      gl = undefined;
      for (const set of Object.values(listeners)) set.clear();
    },
  };
};
