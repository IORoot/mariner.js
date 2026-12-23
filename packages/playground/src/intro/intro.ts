/**
 * The welcome modal's intro panel: a diagram's Source types itself on the right, and behind it the diagram
 * that it makes is redrawn after each line, growing while the camera pulls back. It plays once per page load
 * and rests on the finished diagram, until the replay button is pressed. With reduced motion it is finished from the start, and without WebGL
 * only the text is typed. Everything shown is worked out from `t`, the seconds played.
 */
import { type MapLink, type MapNode, type MarinerMap, render, type View } from "mariner-js";
import type { Step } from "./steps-plugin.ts";
import { countBy, createTyping } from "./typing.ts";

const RENDERER = "iso-lowpoly";
const TYPING_FROM = 0.6;
const TYPING_SECONDS = 24;
/** The caret blinks for a while on the finished text. */
const ENDS = TYPING_FROM + TYPING_SECONDS + 5;
/** A slow frame holds the intro up rather than skipping part of it. */
const LONGEST_STEP = 0.05;
/** The least time between redraws, in milliseconds: at full speed a few lines share one. */
const REDRAW_MS = 110;
/** Screen pixels to a Unit at zoom 1. */
const UNIT_PX = 8;
const EMPTY: MarinerMap = { version: 1, nodes: [], links: [] };

/** From 0 to 1 over `seconds` from `start`, easing at both ends. */
const ease = (t: number, start: number, seconds: number) =>
  (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, (t - start) / seconds)))) / 2;
const mix = (from: number, to: number, part: number) => from + (to - from) * part;

/** The whole Map after each line. */
const mapsOf = (steps: readonly Step[]): MarinerMap[] => {
  const nodes = new Map<string, MapNode>();
  const links = new Map<string, MapLink>();
  return steps.map((step) => {
    for (const node of step.nodes) nodes.set(node.id, node);
    for (const link of step.links) links.set(link.id, link);
    return { ...EMPTY, nodes: [...nodes.values()], links: [...links.values()] };
  });
};

/** What the camera's pan is measured from. */
const middleOf = ({ nodes }: MarinerMap, axis: "x" | "y", size: "width" | "depth") =>
  nodes.length
    ? (Math.min(...nodes.map((node) => node.position[axis])) +
        Math.max(...nodes.map((node) => node.position[axis] + node.size[size]))) /
      2
    : 0;

/** Where the camera is at `t`, for a panel this size. */
const cameraAt = (t: number, map: MarinerMap, width: number, height: number) => {
  const near = height / (UNIT_PX * 21);
  const far = Math.max(width / (UNIT_PX * 345), height / (UNIT_PX * 88));
  const zoom = near * (far / near) ** ease(t, TYPING_FROM + 0.5, TYPING_SECONDS + 2);
  // It moves from the first server to the middle of its platform, which the rest is built around.
  const settled = ease(t, TYPING_FROM + 1.8, 7);
  // At first the diagram stands a little right of the middle, between the name and the text.
  const aside = (width * mix(0.075, 0, ease(t, TYPING_FROM + 6, 16))) / (UNIT_PX * zoom) / Math.SQRT2;
  return {
    camera: {
      panX: mix(2, 13, settled) - aside - middleOf(map, "x", "width"),
      panY: mix(3, 10, settled) + aside - middleOf(map, "y", "depth"),
      zoom,
      yaw: 0,
    },
    /** How plain the labels are: gone before there are enough to clutter it. */
    labels: Math.min(1, Math.max(0, (zoom / near - 0.62) / 0.14)),
  };
};

export const createIntro = (panel: HTMLElement) => {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const stage = panel.querySelector<HTMLElement>(".intro-diagram")!;
  let typing: ReturnType<typeof createTyping> | undefined;
  let maps: MarinerMap[] = [];
  let view: View | undefined;
  let loading: Promise<void> | undefined;
  let playing = false;
  let seen = true;
  let frame = 0;
  let last: number | undefined;
  let t = 0;
  /** How many lines the diagram shows, and when it was last redrawn. */
  let lines = 0;
  let redrawn = 0;
  /** Set by the replay button: it then plays even with reduced motion. */
  let asked = false;

  const draw = () => {
    if (!typing || !panel.clientWidth) return;
    typing.draw(t);
    if (!view) return;
    const due = countBy(typing.lineTimes, t);
    const now = performance.now();
    if (due !== lines && (due === maps.length || now - redrawn >= REDRAW_MS)) {
      view.setMap(maps[due - 1] ?? EMPTY, { renderer: RENDERER, labels: true });
      lines = due;
      redrawn = now;
    }
    const { camera, labels } = cameraAt(t, maps[lines - 1] ?? EMPTY, stage.clientWidth, stage.clientHeight);
    view.setCamera(camera);
    stage.style.setProperty("--labels", String(labels));
  };

  const load = async () => {
    // Apart from the app, which needn't wait for it: Vite takes seconds over it the first time.
    const { default: typed } = await import("./diagram.mariner?steps");
    const code = panel.querySelector<HTMLElement>(".intro-code")!;
    typing = createTyping(code, typed.source, TYPING_FROM, TYPING_SECONDS);
    maps = mapsOf(typed.steps);
    view = await render("", stage, { renderer: RENDERER, labels: true });
    // In place of the message that it couldn't be drawn: the text says enough.
    if (!view) stage.remove();
    new ResizeObserver(draw).observe(panel);
    new IntersectionObserver(([entry]) => {
      seen = entry!.isIntersecting;
      run();
    }).observe(panel);
  };

  const step = (now: number) => {
    frame = 0;
    t += Math.min(LONGEST_STEP, last === undefined ? 0 : (now - last) / 1000);
    last = now;
    if (still.matches && !asked) t = ENDS;
    draw();
    // From here on only the Traffic moves, which the view sees to itself.
    if (t < ENDS) run();
  };

  const run = () => {
    if (playing && seen) frame ||= requestAnimationFrame(step);
    else {
      cancelAnimationFrame(frame);
      frame = 0;
      last = undefined;
    }
  };

  // Beside the X, outside the panel, so that it stays when the panel is scrolled away.
  panel
    .closest("dialog")!
    .querySelector(".intro-replay")!
    .addEventListener("click", () => {
      panel.scrollIntoView({ block: "nearest" });
      t = 0;
      asked = true;
      run();
    });

  return {
    play() {
      playing = true;
      loading ??= load();
      void loading.then(run);
    },
    stop() {
      playing = false;
      // Closed part-way, it isn't sat through again.
      t = ENDS;
      run();
    },
  };
};
