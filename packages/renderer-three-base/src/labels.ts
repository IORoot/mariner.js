/**
 * The label overlay: HTML text over the canvas, so it stays at full screen
 * resolution however coarsely the scene is rendered.
 *
 * Every node gets a label (its id if it has none): an entity's sits above its
 * top face, a platform's on the edge facing the viewer, clear of what stands on
 * it. A collapsed container's also carries its child count. A renderer
 * can label anything else, e.g. a link, by giving an object in its drawing a
 * `userData.label` string; the text sits beside the object's position.
 * Labels that would overlap fade out, node labels outlasting the others.
 */
import type { InfraMap, Theme } from "@infrastructuremap/core";
import { type Camera, type Object3D, Vector3 } from "three";

/** Departure Mono (SIL OFL 1.1, see `fonts/`), a pixel font drawn for 11px. */
const FONT_URL = new URL("../fonts/departure-mono-latin-400-normal.woff2", import.meta.url).href;
const FAMILY = "infrastructuremap-pixel";
const FADE = "opacity 150ms";

/** A label's look, shared by the overlay and the PNG export. CSS px. */
const FONT = `11px/14px ${FAMILY},monospace`;
const LINE_HEIGHT = 14;
const PADDING = { x: 4, y: 1 };
/** Space between a label's text and its badge, which has `PADDING.x` of its own. */
const BADGE_GAP = 4;

/** A drawing's own way of setting names. */
export interface LabelStyle {
  /** A CSS font family list. */
  readonly font: string;
  /** In CSS px. */
  readonly size: number;
  readonly weight?: number;
  /** An object's name goes under its footprint, clear of it, instead of over its top. */
  readonly below?: boolean;
}

export interface Box {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface Candidate {
  /** Where the label may go, best first. */
  readonly spots: readonly Box[];
  /** Higher wins a crowded place. */
  readonly priority: number;
  /** The spot it is showing in. Kept if possible, so that labels don't flicker. */
  readonly last: number | undefined;
}

const overlap = (a: Box, b: Box) =>
  a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height;

/** The spot to show each label in so that no two overlap; `undefined` hides it. */
export const uncrowded = (candidates: readonly Candidate[]): (number | undefined)[] => {
  const chosen: (number | undefined)[] = candidates.map(() => undefined);
  const kept: Box[] = [];
  const ranked = [...candidates.entries()].sort(
    ([, a], [, b]) => b.priority - a.priority || Number(b.last !== undefined) - Number(a.last !== undefined),
  );
  for (const [index, { spots, last }] of ranked) {
    const order = [...spots.keys()];
    if (last !== undefined) order.unshift(last);
    const spot = order.find((i) => kept.every((other) => !overlap(spots[i]!, other)));
    if (spot === undefined) continue;
    kept.push(spots[spot]!);
    chosen[index] = spot;
  }
  return chosen;
};

/**
 * Spots as offsets from the anchor, in label widths and heights. A node's label
 * sits above it. Another label may also drop below, to either side, clear of the
 * node labels along its cable.
 */
const ABOVE = [-0.5, -1] as const;
const NODE_SPOTS = [ABOVE];
const OTHER_SPOTS = [ABOVE, [-1, 0], [0, 0]] as const;

interface Point {
  readonly x: number;
  readonly y: number;
}

/**
 * Where a platform's label may go, best first, given its top face's corners on
 * screen (CSS px, y down) in order round the face.
 */
export const platformSpots = (corners: readonly Point[], size: { readonly width: number; readonly height: number }): Box[] => {
  const front = corners.reduce((best, corner, index) => (corner.y > corners[best]!.y ? index : best), 0);
  const tip = corners[front]!;
  const centred = ({ x, y }: Point, down = -0.5): Box => ({ ...size, left: x - size.width / 2, top: y + down * size.height });
  const edges = [1, 3].map((step) => {
    const end = corners[(front + step) % 4]!;
    return { x: (tip.x + end.x) / 2, y: (tip.y + end.y) / 2, run: Math.abs(tip.x - end.x) };
  });
  // The wider edge is the one more nearly facing us; level ones keep left before right.
  edges.sort((a, b) => (Math.abs(a.run - b.run) > 1 ? b.run - a.run : a.x - b.x));
  return [...edges.map((middle) => centred(middle)), centred(tip, 0)];
};

interface Label {
  readonly element: HTMLElement;
  /** World position the label belongs to; a platform's top corners, in order round it. */
  readonly anchors: readonly Vector3[];
  /** Shown beside the text in inverted colours. */
  readonly badge?: string | undefined;
  readonly priority: number;
  placed?: boolean;
  /** Goes under the lowest of its anchors on screen. */
  readonly below?: boolean;
  /** The spot it is showing in; absent while hidden. */
  spot: number | undefined;
  /** Where it was last drawn, in CSS px from the view's top left. */
  box?: Box;
  size?: { readonly width: number; readonly height: number };
}

export const createLabelOverlay = (document: Document, redraw: () => void, own?: LabelStyle) => {
  const lineHeight = own ? Math.round(own.size * 1.3) : LINE_HEIGHT;
  const font = own ? `${own.weight ?? 400} ${own.size}px/${lineHeight}px ${own.font}` : FONT;
  const element = document.createElement("div");
  element.style.cssText = "position:absolute;inset:0;overflow:hidden;pointer-events:none";
  let labels: Label[] = [];
  let theme: Theme;

  const face = new FontFace(FAMILY, `url("${FONT_URL}")`);
  document.fonts.add(face);
  const ready = face.load().then(
    () => {
      for (const label of labels) delete label.size;
      redraw();
    },
    () => {}, // The monospace fallback will do.
  );

  const create = (text: string, anchors: readonly Vector3[], priority: number, badge?: string): Label => {
    const span = document.createElement("span");
    span.textContent = text;
    span.style.cssText =
      `position:absolute;top:0;left:0;white-space:nowrap;padding:${PADDING.y}px ${PADDING.x}px;` +
      `font:${font};color:${theme.text};background:${theme.textBackground}`;
    if (badge !== undefined) {
      const mark = document.createElement("span");
      mark.textContent = badge;
      mark.style.cssText =
        `margin-left:${BADGE_GAP}px;padding:0 ${PADDING.x}px;color:${theme.textBackground};background:${theme.text}`;
      span.append(mark);
    }
    return { element: span, anchors, badge, priority, spot: undefined };
  };

  return {
    element,

    /** Settles once the pixel font has loaded, or failed to. */
    ready,

    /**
     * Call when the Map or its drawing changes, then `draw`. Returns each node
     * label's anchors, to move it with its node.
     */
    update(map: InfraMap, content: Object3D, nextTheme: Theme) {
      theme = nextTheme;
      const platforms = new Set(map.nodes.map((node) => node.parent));
      labels = map.nodes.map(({ id, label, position, size, childCount }) => {
        const [x, y, z] = [position.x, position.z + size.height, position.y];
        const below = own?.below === true && !platforms.has(id);
        const floor = below ? position.z : y;
        const anchors = platforms.has(id) || below
          ? [
              new Vector3(x, floor, z),
              new Vector3(x + size.width, floor, z),
              new Vector3(x + size.width, floor, z + size.depth),
              new Vector3(x, floor, z + size.depth),
            ]
          : [new Vector3(x + size.width / 2, y, z + size.depth / 2)];
        // A collapsed container's label says what it is hiding, so it outranks the
        // rest. A platform has other spots to go to, so it gives way to entities.
        if (childCount !== undefined) return { ...create(label ?? id, anchors, 2, String(childCount)), below };
        return { ...create(label ?? id, anchors, platforms.has(id) ? 0.5 : 1), below };
      });
      content.updateMatrixWorld();
      content.traverse((object) => {
        const text: unknown = object.userData.label;
        if (typeof text === "string") labels.push(create(text, [object.getWorldPosition(new Vector3())], 0));
      });
      element.replaceChildren(...labels.map((label) => label.element));
      return new Map(map.nodes.map(({ id }, index) => [id, labels[index]!.anchors]));
    },

    /**
     * Moves the labels to match the camera. Call in the same task as the render,
     * so both reach the screen in one frame.
     */
    draw(camera: Camera, canvas: HTMLCanvasElement) {
      const { clientWidth: width, clientHeight: height } = canvas;
      const ratio = window.devicePixelRatio;
      // Whole device pixels, or the pixel font blurs.
      const snap = (value: number) => Math.round(value * ratio) / ratio;
      const candidates = labels.map((label) => {
        label.size ??= { width: label.element.offsetWidth, height: label.element.offsetHeight };
        const size = label.size;
        const points = label.anchors.map((anchor) => {
          const { x, y } = anchor.clone().project(camera);
          return { x: ((x + 1) * width) / 2, y: ((1 - y) * height) / 2 };
        });
        const { x, y } = points[0]!;
        /** Under a footprint: centred on it, just past its near edge there, or a line lower. */
        const under = () => {
          const middle = points.reduce((sum, point) => sum + point.x, 0) / points.length;
          const edge = Math.max(
            ...points.map((from, i) => {
              const to = points[(i + 1) % points.length]!;
              const t = (middle - from.x) / (to.x - from.x);
              return t >= 0 && t <= 1 ? from.y + (to.y - from.y) * t : -Infinity;
            }),
          );
          return [0.05, 1.15].map((down) => ({ ...size, left: middle - size.width / 2, top: edge + down * size.height }));
        };
        const boxes = label.below
          ? under()
          : points.length > 1
            ? platformSpots(points, size)
            : (label.priority > 0 ? NODE_SPOTS : OTHER_SPOTS).map(([across, down]) => ({
                ...size,
                left: x + across * size.width,
                top: y + down * size.height,
              }));
        const spots = boxes.map((box) => ({ ...box, left: snap(box.left), top: snap(box.top) }));
        return { spots, priority: label.priority, last: label.spot };
      });
      const chosen = uncrowded(candidates);
      labels.forEach((label, index) => {
        label.spot = chosen[index];
        // A hidden label fades out in its best spot.
        label.box = candidates[index]!.spots[label.spot ?? 0]!;
        const { left, top } = label.box;
        const { style } = label.element;
        style.transform = `translate(${left}px,${top}px)`;
        // No fade the first time, or a re-parse would blink every label.
        style.transition = label.placed ? FADE : "none";
        style.opacity = label.spot === undefined ? "0" : "1";
        label.placed = true;
      });
    },

    /** Labels showing within the canvas, as of the last `draw`, out of all of them. */
    count({ clientWidth: width, clientHeight: height }: HTMLCanvasElement) {
      const view = { left: 0, top: 0, width, height };
      const shown = labels.filter(({ spot, box }) => spot !== undefined && box && overlap(box, view)).length;
      return { shown, total: labels.length };
    },

    /**
     * Draws the showing labels, as of the last `draw` and without any fade, onto
     * a context scaled to CSS px.
     */
    paint(context: CanvasRenderingContext2D) {
      context.font = font;
      context.textBaseline = "alphabetic";
      // Where CSS puts the baseline: the font centred in the line box.
      const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } = context.measureText("M");
      const baseline = PADDING.y + (lineHeight - ascent - descent) / 2 + ascent;
      for (const { element, badge, box, spot } of labels) {
        if (!box || spot === undefined) continue;
        context.fillStyle = theme.textBackground;
        context.fillRect(box.left, box.top, box.width, box.height);
        context.fillStyle = theme.text;
        // The element's own text, without the badge's.
        const text = element.firstChild!.textContent!;
        const [left, top] = [box.left + PADDING.x, box.top];
        context.fillText(text, left, top + baseline);
        if (badge === undefined) continue;
        const mark = left + context.measureText(text).width + BADGE_GAP;
        context.fillStyle = theme.text;
        context.fillRect(mark, top + PADDING.y, context.measureText(badge).width + 2 * PADDING.x, lineHeight);
        context.fillStyle = theme.textBackground;
        context.fillText(badge, mark + PADDING.x, top + baseline);
      }
    },

    dispose() {
      document.fonts.delete(face);
      element.remove();
      labels = [];
    },
  };
};
