/**
 * The panel of a diagram with Levels: a stack of isometric SVG plates in the bottom right that switches Level and
 * Layer. Only the current Level is opened into its Layers. It scrolls when tall, can be minimised to a button, and
 * stays in the corner: the room it takes is left in CSS variables for the properties panel and metrics list.
 */
import { reducedMotion } from "./fade.ts";
import type { MapLayer, MapLevel } from "./map.ts";
import type { View } from "./view.ts";

const MARK = 'data-mariner="levels"';
const STEP_MS = 70;
/** A flick skips plates rather than take more steps than this, however tall the stack. */
const MAX_STEPS = 5;
const COLOURS = ["#3ec8ff", "#ff3d7f", "#ffbf3d", "#7cff6b", "#b48cff", "#ff8a3d"];

// A plate is W by H; the rest is spacing, all in viewBox units.
const CENTRE = 155;
const W = 128;
const H = 64;
const DEPTH = 9;
const GAP = 26;

const M = `[${MARK}]`;
/** `--paper` is the diagram's background and `--ink` what reads on it. */
const mix = (percent: number, colour = "var(--ink)", into = "var(--paper)") =>
  `color-mix(in srgb,${colour} ${percent}%,${into})`;
// The panel's look is in this sheet, not inline, so that a page can restyle it. On a DaisyUI page it takes the
// theme's surface, as the playground's properties panel does; elsewhere the diagram's colours.
const CSS = `
${M}{--paper:var(--color-base-100,var(--diagram-paper));--ink:var(--color-base-content,var(--diagram-ink));position:absolute;right:12px;bottom:12px;z-index:3;box-sizing:border-box;display:flex;flex-direction:column;width:var(--width);max-width:min(45%,calc(100% - 24px));max-height:45%;background:${mix(90, "var(--paper)", "transparent")};color:var(--ink);border:1px solid var(--color-base-300,${mix(18)});border-radius:var(--radius-box,.5rem);box-shadow:0 8px 24px rgb(0 0 0/.14);font:12px/16px var(--font-sans,system-ui,sans-serif);text-align:left}
${M} header{display:flex;justify-content:space-between;align-items:center;padding:4px 4px 0 12px;font-weight:600}
${M} button{all:unset;box-sizing:border-box;display:grid;place-items:center;width:28px;height:28px;border-radius:var(--radius-field,.25rem);cursor:pointer}
${M} button:hover{background:${mix(10)}}
${M} button:focus-visible{outline:2px solid var(--ink)}
${M} .body{min-height:0;overflow-y:auto;overscroll-behavior:contain}
${M} svg.stack{display:block;width:100%;height:auto}
${M} .open{display:none;width:auto;height:36px;grid-auto-flow:column;gap:8px;padding:0 10px;min-width:0;font-weight:600}
${M} .open span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
${M} .open svg{flex:none}
${M}[data-minimised]{width:auto;max-height:none;max-width:calc(100% - 24px)}
${M}[data-minimised] :is(header,.body){display:none}
${M}[data-minimised] .open{display:grid}
${M} .p{cursor:pointer;transition:transform .15s ease,opacity .12s ease;outline:none}
${M} .p>:not(text){opacity:var(--o);transition:opacity .12s ease}
${M} .p:not([aria-hidden]):hover>:not(text),${M} .p:focus-visible>:not(text){opacity:1}
${M} .p:focus-visible .top{stroke:var(--ink);stroke-width:2.5;stroke-dasharray:none}
${M} .lv .top{fill:${mix(8)};stroke:${mix(65)};stroke-width:.8}
${M} .lv .side{fill:${mix(22)};stroke:${mix(65)};stroke-width:.6}
${M} .lv.on .top{fill:${mix(14)};stroke:var(--ink);stroke-width:1.2}
${M} .lv.on .side{fill:${mix(50)};stroke:var(--ink)}
${M} .ly{--edge:${mix(70, "var(--c)", "var(--ink)")}}
${M} .ly .top{fill:var(--c);fill-opacity:.08;stroke:var(--edge);stroke-width:1;stroke-dasharray:3 2}
${M} .ly.on .top{fill-opacity:.25;stroke-dasharray:none;stroke-width:1.3}
${M} .link{stroke:var(--edge);stroke-width:1.5}
${M} .guide{stroke:${mix(45)};stroke-width:.5;stroke-dasharray:1 2}
${M} .lead{stroke:${mix(40)};stroke-width:.6}
${M} .node{fill:var(--ink)}
${M} text{fill:var(--ink);stroke:var(--paper);stroke-width:2.5;stroke-linejoin:round;paint-order:stroke;font-family:var(--font-sans,system-ui,sans-serif)}
${M} .lv text{font-size:11px;font-weight:800;letter-spacing:.12em;text-anchor:end}
${M} .ly text{font-size:9px;font-weight:500;fill:${mix(55, "var(--c)", "var(--ink)")}}
${M} .ly.on text{font-weight:800}
@media (prefers-reduced-motion:reduce){${M} .p,${M} .p>*{transition:none}}`;

/** Near-black on a light background and near-white on a dark one. */
const inkOn = (paper: string) => {
  const hex = paper.slice(1).length < 6 ? paper.slice(1).replace(/./g, "$&$&") : paper.slice(1);
  const [r, g, b] = [0, 2, 4].map((at) => Number.parseInt(hex.slice(at, at + 2), 16)) as [number, number, number];
  return 0.299 * r + 0.587 * g + 0.114 * b > 140 ? "#14161c" : "#f2f4f8";
};

type Point = readonly [number, number];

/** Where each Node's middle sits on the unit plate, keeping the layout's shape. */
const spots = ({ nodes }: MapLayer) => {
  const xs = nodes.flatMap((n) => [n.position.x, n.position.x + n.size.width]);
  const ys = nodes.flatMap((n) => [n.position.y, n.position.y + n.size.depth]);
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const span = Math.max(right - left, bottom - top) || 1;
  const on = (x: number, y: number): Point => [
    0.5 + ((x - (left + right) / 2) / span) * 0.8,
    0.5 + ((y - (top + bottom) / 2) / span) * 0.8,
  ];
  const at = new Map(nodes.map((n) => [n.id, on(n.position.x + n.size.width / 2, n.position.y + n.size.depth / 2)]));
  return { on, at };
};

/** The isometric view from the same corner as the default Camera. */
const project = ([u, v]: Point): Point => [CENTRE + ((u - v) * W) / 2, ((u + v) * H) / 2];

/** What the plates are drawn from: they are built again only when this changes, so focus and scrolling stay. */
const drawnFrom = (levels: readonly MapLevel[]) =>
  JSON.stringify(
    levels.map(({ name, layers }) => [
      name,
      layers.map((layer) => [
        layer.name,
        layer.nodes.map(({ id, parent, position, size }) => [id, parent, position, size]),
        layer.links.map(({ from, to, fromPoint, toPoint }) => [from, to, fromPoint, toPoint]),
      ]),
    ]),
  );

/** `background` is the diagram's, as a CSS hex colour. */
export const createPanel = (
  element: HTMLElement,
  view: Pick<View, "levels" | "current" | "show">,
  background: () => string,
) => {
  let panel: HTMLElement | undefined;
  let svg: SVGSVGElement;
  let body: HTMLElement;
  let minimised = false;
  let built = "";
  /** Every Layer, from the top of the stack to the bottom: the order a flick goes through. */
  let order: { level: number; layer: number }[] = [];
  let slabs: SVGGElement[] = [];
  let sheets: SVGGElement[][] = [];
  let timer: ReturnType<typeof setInterval> | undefined;

  const make = <K extends keyof SVGElementTagNameMap>(tag: K, attributes: object, parent: Element) => {
    const made = element.ownerDocument.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [name, value] of Object.entries(attributes)) made.setAttribute(name, String(value));
    return parent.appendChild(made);
  };

  /** How much of the corner the panel takes, with a gap, for whatever else sits there to keep clear of. */
  const room = new ResizeObserver(() => {
    for (const [side, size] of [
      ["width", panel?.offsetWidth],
      ["height", panel?.offsetHeight],
    ] as const)
      element.style.setProperty(`--mariner-levels-${side}`, `${size ? size + 8 : 0}px`);
  });

  const flick = (level: number, layer: number) => {
    clearInterval(timer);
    if (reducedMotion(element)) {
      void view.show(level, layer);
      return;
    }
    const index = (ref: { level: number; layer: number }) =>
      order.findIndex((s) => s.level === ref.level && s.layer === ref.layer);
    const to = index({ level, layer });
    let last = index(view.current());
    const stride = Math.ceil(Math.abs(to - last) / MAX_STEPS);
    const step = () => {
      const at = index(view.current());
      // Somewhere this flick didn't go means the caller has moved the view.
      if (at !== last || at === to) return clearInterval(timer);
      last = at + Math.sign(to - at) * Math.min(stride, Math.abs(to - at));
      void view.show(order[last]!.level, order[last]!.layer);
    };
    timer = setInterval(step, STEP_MS);
    step();
  };

  const plate = (className: string, label: string, pick: () => void) => {
    const g = make("g", { class: `p ${className}`, role: "button", "aria-label": label }, svg);
    g.addEventListener("click", pick);
    g.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      pick();
    });
    return g;
  };

  const outline = (g: SVGGElement, depth: number) => {
    const [back, right, front, left] = (
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ] as const
    ).map(project) as [Point, Point, Point, Point];
    const down = ([x, y]: Point): Point => [x, y + depth];
    const polygon = (name: string, points: Point[]) => make("polygon", { class: name, points: points.join(" ") }, g);
    if (depth) {
      polygon("side", [left, front, down(front), down(left)]);
      polygon("side", [front, right, down(right), down(front)]);
    }
    polygon("top", [back, right, front, left]);
  };

  const line = (g: SVGGElement, name: string, [x1, y1]: Point, [x2, y2]: Point) =>
    make("line", { class: name, x1, y1, x2, y2 }, g);

  const dots = (g: SVGGElement, layer: MapLayer, r: number) => {
    // A Platform is the plate its Nodes stand on, so only what stands alone gets a dot.
    const platforms = new Set(layer.nodes.map((n) => n.parent));
    for (const [id, spot] of spots(layer).at) {
      const [cx, cy] = project(spot);
      if (!platforms.has(id)) make("circle", { class: "node", cx, cy, r }, g);
    }
  };

  const html = <K extends keyof HTMLElementTagNameMap>(tag: K, parent: Element, text = "") => {
    const made = parent.appendChild(element.ownerDocument.createElement(tag));
    made.textContent = text;
    return made;
  };

  const toggle = (parent: Element, label: string, text: string) => {
    const made = html("button", parent, text);
    made.type = "button";
    made.setAttribute("aria-label", label);
    made.addEventListener("click", () => {
      minimised = !minimised;
      // Names can't be measured while hidden, so this also draws what changed meanwhile.
      draw();
      panel!.querySelector<HTMLElement>(minimised ? ".open" : "header button")!.focus();
    });
    return made;
  };

  const build = (levels: readonly MapLevel[]) => {
    panel = html("div", element);
    panel.setAttribute("data-mariner", "levels");
    room.observe(panel);
    panel.setAttribute("role", "group");
    panel.setAttribute("aria-label", "Levels and layers");
    // Scrolling the panel is not zooming the diagram, and its keys are not the diagram's: Delete would delete.
    panel.addEventListener("wheel", (event) => event.stopPropagation());
    panel.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") event.stopPropagation();
    });
    html("style", panel, CSS);
    const header = html("header", panel, "Levels");
    toggle(header, "Minimise levels and layers", "\u2013");
    body = html("div", panel);
    body.className = "body";
    const open = toggle(panel, "Show levels and layers", "");
    open.className = "open";
    const icon = make("svg", { viewBox: "0 0 24 24", width: 20, height: 20, "aria-hidden": true }, open);
    const stroke = { fill: "none", stroke: "currentColor", "stroke-width": 1.6, "stroke-linejoin": "round" };
    make("path", { d: "M12 3 21 8 12 13 3 8ZM3 12l9 5 9-5M3 16l9 5 9-5", ...stroke }, icon);
    html("span", open);
    svg = make("svg", { class: "stack" }, body);
    const names = [...new Set(levels.flatMap((l) => l.layers.flatMap((s) => s.name ?? [])))];
    order = [];
    slabs = [];
    sheets = [];
    // Bottom of the stack first, so that what is higher paints over it.
    levels.forEach(({ name, layers }, i) => {
      const slab = plate("lv", `${name} level`, () => {
        const { level, layer } = view.current();
        // The open Level's slab stays put, and ends any flick.
        flick(i, level === i ? layer : 0);
      });
      outline(slab, DEPTH);
      dots(slab, layers[0]!, 2.2);
      line(slab, "lead", [CENTRE - 76, H / 2], [CENTRE - 64, H / 2]);
      make("text", { x: CENTRE - 79, y: H / 2 + 4 }, slab).textContent = name.toUpperCase();
      slabs.push(slab);
      order.unshift(...layers.map((_, layer) => ({ level: i, layer })));

      sheets[i] = [];
      for (let j = layers.length - 1; j >= 0; j--) {
        const layer = layers[j]!;
        // A Level without `layer` blocks is its slab alone.
        if (layer.name === undefined) continue;
        const sheet = plate("ly", `${name}, ${layer.name} layer`, () => flick(i, j));
        sheet.style.setProperty("--c", COLOURS[names.indexOf(layer.name) % COLOURS.length]!);
        outline(sheet, 0);
        const { on, at } = spots(layer);
        for (const spot of at.values()) {
          const [x, y] = project(spot);
          line(sheet, "guide", [x, y], [x, y + GAP]);
        }
        for (const link of layer.links) {
          const from = link.from ? at.get(link.from) : link.fromPoint && on(link.fromPoint.x, link.fromPoint.y);
          const to = link.to ? at.get(link.to) : link.toPoint && on(link.toPoint.x, link.toPoint.y);
          if (from && to) line(sheet, "link", project(from), project(to));
        }
        dots(sheet, layer, 1.4);
        line(sheet, "lead", [CENTRE + 64, H / 2], [CENTRE + 74, H / 2]);
        make("text", { x: CENTRE + 77, y: H / 2 + 3 }, sheet).textContent = layer.name;
        sheets[i]![j] = sheet;
      }
    });
  };

  const place = (g: SVGGElement, y: number, opacity: number, on: boolean, shown = true) => {
    g.style.transform = `translateY(${y}px)`;
    // Only the plate dims: a dimmed name can't be read.
    g.style.setProperty("--o", String(opacity));
    g.style.opacity = shown ? "1" : "0";
    g.style.pointerEvents = shown ? "auto" : "none";
    g.setAttribute("tabindex", shown ? "0" : "-1");
    g.setAttribute("aria-pressed", String(on));
    g.toggleAttribute("aria-hidden", !shown);
    g.classList.toggle("on", on);
  };

  /** Fits the view box round the plates and names, however long. */
  const frame = (height: number) => {
    const texts = [...svg.querySelectorAll("text")].map((t) => ({
      x: t.x.baseVal[0]!.value,
      width: t.getComputedTextLength(),
      end: !!t.closest(".lv"),
    }));
    const left = Math.min(CENTRE - W / 2, ...texts.map((t) => (t.end ? t.x - t.width : t.x))) - 10;
    const width = Math.max(CENTRE + W / 2, ...texts.map((t) => (t.end ? t.x : t.x + t.width))) + 10 - left;
    svg.setAttribute("viewBox", `${left} 0 ${width} ${height}`);
    panel!.style.setProperty("--width", `${width + 2}px`);
    return width;
  };

  /** Call after anything that changes the Levels, the current one or the background. */
  const draw = () => {
    const levels = view.levels();
    const next = levels.length ? drawnFrom(levels) : "";
    if (next !== built) {
      built = next;
      clearInterval(timer);
      panel?.remove();
      panel = undefined;
      if (levels.length) build(levels);
    }
    if (!panel) return;
    const paper = background();
    panel.style.setProperty("--diagram-paper", paper);
    panel.style.setProperty("--diagram-ink", inkOn(paper));
    panel.toggleAttribute("data-minimised", minimised);
    const { level, layer } = view.current();
    const here = levels[level]!;
    const where = [here.name, here.layers[layer]!.name].filter(Boolean).join(" \u00b7 ");
    panel.querySelector(".open span")!.textContent = where;
    panel.querySelector(".open")!.setAttribute("aria-label", `Show levels and layers: ${where}`);
    if (minimised) return;
    let y = 10;
    /** How far down the stack the selected plate is. */
    let selected = 0;
    for (let i = levels.length - 1; i >= 0; i--) {
      const open = i === level;
      const count = sheets[i]!.filter(Boolean).length;
      const base = open ? y + GAP * count : y;
      sheets[i]!.forEach((sheet, j) => {
        const on = open && j === layer;
        place(sheet, open ? y + GAP * j : base, on ? 1 : 0.55, on, open);
        if (on) selected = y + GAP * j;
      });
      place(slabs[i]!, base, open ? 1 : 0.65, open);
      if (open && !count) selected = base;
      y = base + H;
    }
    // Keeps the selected plate in the middle of what a tall stack shows.
    const width = frame(y + DEPTH + 8);
    const top = (selected + H / 2) * (svg.clientWidth / width) - body.clientHeight / 2;
    body.scrollTo({ top, behavior: reducedMotion(element) ? "auto" : "smooth" });
  };

  // Names can't be measured while the view is hidden, so this draws them again once it is seen.
  const resized = new ResizeObserver(() => draw());
  resized.observe(element);

  return {
    draw,
    dispose() {
      resized.disconnect();
      room.disconnect();
      element.style.removeProperty("--mariner-levels-width");
      element.style.removeProperty("--mariner-levels-height");
      clearInterval(timer);
      panel?.remove();
    },
  };
};
