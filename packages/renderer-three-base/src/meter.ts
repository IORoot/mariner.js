/**
 * The performance meter: an overlay toggled with `P`. While hidden it does
 * nothing per frame. While shown, each frame costs a few timestamps and a GPU
 * timer query; the text, graph and on-screen counts refresh four times a second.
 *
 * Drawing is on demand, so FPS and frame time are the rate at which the browser
 * is producing frames: the display's refresh rate unless drawing holds it up.
 */
import { type MarinerMap, parseTimings, type Position } from "@mariner/core";
import { type Camera, Vector3, type WebGLRenderer } from "three";

/** A ground-and-elevation point in clip space, -1 to 1 across the view. */
/** Map x, y, z to the canvas's -1..1 square, as `onScreenCounts` reads it. */
export const projector = (camera: Camera) => {
  const point = new Vector3();
  return (x: number, y: number, z: number) => {
    point.set(x, z, y).project(camera);
    return { x: point.x, y: point.y };
  };
};

type Point = { readonly x: number; readonly y: number };

/** Whether the segment enters the view (Liang–Barsky clipping). */
const crosses = (a: Point, b: Point) => {
  let enter = 0;
  let leave = 1;
  for (const [from, delta] of [
    [a.x, b.x - a.x],
    [a.y, b.y - a.y],
  ] as const) {
    if (delta === 0) {
      if (Math.abs(from) > 1) return false;
      continue;
    }
    const [near, far] = [(-1 - from) / delta, (1 - from) / delta].sort((p, q) => p - q) as [number, number];
    enter = Math.max(enter, near);
    leave = Math.min(leave, far);
  }
  return enter <= leave;
};

/** How many of the Map's nodes and links are at least partly in view. */
export const onScreenCounts = ({ nodes, links }: MarinerMap, camera: Camera) => {
  const project = projector(camera);
  const nodeSeen = ({ position: p, size }: MarinerMap["nodes"][number]) => {
    let left = Infinity;
    let right = -Infinity;
    let bottom = Infinity;
    let top = -Infinity;
    for (let corner = 0; corner < 8; corner++) {
      const { x, y } = project(
        p.x + (corner & 1 ? size.width : 0),
        p.y + (corner & 2 ? size.depth : 0),
        p.z + (corner & 4 ? size.height : 0),
      );
      left = Math.min(left, x);
      right = Math.max(right, x);
      bottom = Math.min(bottom, y);
      top = Math.max(top, y);
    }
    return left <= 1 && right >= -1 && bottom <= 1 && top >= -1;
  };
  const linkSeen = ({ path }: MarinerMap["links"][number]) => {
    const on = ({ x, y, z }: Position) => project(x, y, z);
    return path.some((to, index) => index > 0 && crosses(on(path[index - 1]!), on(to)));
  };
  return { nodes: nodes.filter(nodeSeen).length, links: links.filter(linkSeen).length };
};

const REFRESH_MS = 250;
/** Frames in the history graph, one bar each. */
const HISTORY = 90;
const GRAPH = { width: HISTORY * 2, height: 32, budget: 1000 / 60 };
/** A longer gap means the tab was hidden, not that a frame was slow. */
const STALL_MS = 1000;
/** Timer queries awaiting a result; more than this and a frame goes unmeasured. */
const MAX_QUERIES = 8;

/** Typing a "p" into the page is not a request for the meter. */
const isTyping = (target: EventTarget | null) => {
  const element = target as HTMLElement | null;
  return !!element && (element.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(element.tagName));
};

export interface MeterOptions {
  readonly document: Document;
  readonly gl: WebGLRenderer;
  readonly camera: Camera;
  countLabels(): { readonly shown: number; readonly total: number };
  /** Draw a frame, so that a meter just shown has something to report. */
  redraw(): void;
  readonly visible: boolean;
}

export const createMeter = ({ document, gl, camera, countLabels, redraw, visible }: MeterOptions) => {
  const element = document.createElement("div");
  // A bar of readings; a host page restyles it by its `data-mariner` hooks.
  element.dataset["mariner"] = "meter";
  element.style.cssText =
    "position:absolute;top:8px;left:8px;max-width:calc(100% - 130px);display:flex;flex-wrap:wrap;align-items:center;" +
    "gap:4px 12px;padding:6px 10px;border-radius:8px;pointer-events:none;contain:content;" +
    "font:11px/14px monospace;color:#fff1e8;background:#000c";
  const readings = document.createElement("div");
  readings.style.cssText = "display:flex;flex-wrap:wrap;gap:4px 12px";
  const graph = document.createElement("canvas");
  graph.width = GRAPH.width;
  graph.height = GRAPH.height;
  graph.style.cssText = "display:block;width:90px;height:24px";
  element.append(readings, graph);

  // `gl.info` must cover every pass of a frame, not only the last one.
  gl.info.autoReset = false;
  const context = gl.getContext() as WebGL2RenderingContext;
  const timer = context.getExtension("EXT_disjoint_timer_query_webgl2");

  let map: MarinerMap | undefined;
  let shown = false;
  let tick = 0;
  let lastFrame: number | undefined;
  let lastRefresh = 0;
  const history: number[] = [];
  let intervals = { total: 0, count: 0 };
  let started = 0;
  let drawing = 0;
  let cpuMs: number | undefined;
  let gpuMs: number | undefined;
  let calls = 0;
  let triangles = 0;
  let query: WebGLQuery | undefined;
  const queries: WebGLQuery[] = [];

  const collectQueries = () => {
    while (queries[0] && context.getQueryParameter(queries[0], context.QUERY_RESULT_AVAILABLE)) {
      // A "disjoint" GPU (e.g. a clock change) makes the timing meaningless.
      if (!context.getParameter(timer!.GPU_DISJOINT_EXT)) {
        gpuMs = context.getQueryParameter(queries[0], context.QUERY_RESULT) / 1e6;
      }
      context.deleteQuery(queries.shift()!);
    }
  };

  const ms = (value: number | undefined) => (value === undefined ? "-" : `${value.toFixed(1)} ms`);

  const refresh = () => {
    const frame = intervals.count ? intervals.total / intervals.count : undefined;
    intervals = { total: 0, count: 0 };
    const seen = map && onScreenCounts(map, camera);
    const labels = countLabels();
    const timings = map && parseTimings(map);
    const heap = (performance as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize;
    readings.replaceChildren(
      ...[
        ["FPS", frame === undefined ? "-" : String(Math.round(1000 / frame))],
        ["frame", ms(frame)],
        ["CPU", ms(cpuMs)],
        ["GPU", timer ? ms(gpuMs) : "n/a"],
        ["nodes", `${seen?.nodes ?? 0} / ${map?.nodes.length ?? 0}`],
        ["links", `${seen?.links ?? 0} / ${map?.links.length ?? 0}`],
        ["labels", `${labels.shown} / ${labels.total}`],
        ["draw calls", String(calls)],
        ["triangles", String(triangles)],
        ["memory", heap === undefined ? "n/a" : `${(heap / 2 ** 20).toFixed(0)} MB`],
        ["parse", timings ? ms(timings.parseMs) : "n/a"],
        ["layout", timings ? ms(timings.layoutMs) : "n/a"],
      ].map(([name, value]) => {
        const reading = document.createElement("div");
        const title = document.createElement("span");
        title.textContent = `${name} `;
        title.style.opacity = "0.6";
        const figure = document.createElement("b");
        figure.textContent = value!;
        reading.append(title, figure);
        return reading;
      }),
    );

    const pen = graph.getContext("2d")!;
    pen.clearRect(0, 0, GRAPH.width, GRAPH.height);
    // Full height is three 60 Hz frames; slower ones are cut off there, so one stall can't flatten the rest.
    const scale = GRAPH.height / (3 * GRAPH.budget);
    history.forEach((value, index) => {
      pen.fillStyle = value > GRAPH.budget * 1.5 ? "#ff004d" : "#00e436";
      const height = Math.max(1, value * scale);
      pen.fillRect(index * 2, GRAPH.height - height, 2, height);
    });
    pen.fillStyle = "#c2c3c7";
    pen.fillRect(0, Math.round(GRAPH.height - GRAPH.budget * scale), GRAPH.width, 1);
  };

  const frame = (now: number) => {
    const interval = lastFrame === undefined ? undefined : now - lastFrame;
    lastFrame = now;
    if (interval !== undefined && interval < STALL_MS) {
      intervals.total += interval;
      intervals.count++;
      history.push(interval);
      if (history.length > HISTORY) history.shift();
    }
    // Several events may each have drawn since the last frame.
    if (drawing > 0) cpuMs = drawing;
    drawing = 0;
    if (timer) collectQueries();
    if (now - lastRefresh >= REFRESH_MS) {
      lastRefresh = now;
      refresh();
    }
    tick = requestAnimationFrame(frame);
  };

  const show = (next: boolean) => {
    shown = next;
    element.style.display = shown ? "" : "none";
    cancelAnimationFrame(tick);
    if (!shown) return;
    lastFrame = undefined;
    lastRefresh = 0;
    history.length = 0;
    intervals = { total: 0, count: 0 };
    tick = requestAnimationFrame(frame);
    redraw();
  };

  const onKey = (event: KeyboardEvent) => {
    if (event.key.toLowerCase() !== "p" || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (!isTyping(event.target)) show(!shown);
  };
  document.addEventListener("keydown", onKey);
  show(visible);

  return {
    element,

    setMap(next: MarinerMap) {
      map = next;
    },

    /** Call before the first GL call of a frame. */
    begin() {
      gl.info.reset();
      if (!shown) return;
      started = performance.now();
      if (timer && queries.length < MAX_QUERIES) {
        query = context.createQuery();
        context.beginQuery(timer.TIME_ELAPSED_EXT, query);
      }
    },

    /** Call when the frame's work is done. */
    end() {
      if (query) {
        context.endQuery(timer!.TIME_ELAPSED_EXT);
        queries.push(query);
        query = undefined;
      }
      if (!shown) return;
      drawing += performance.now() - started;
      ({ calls, triangles } = gl.info.render);
    },

    dispose() {
      document.removeEventListener("keydown", onKey);
      cancelAnimationFrame(tick);
      for (const pending of queries.splice(0)) context.deleteQuery(pending);
      element.remove();
    },
  };
};
