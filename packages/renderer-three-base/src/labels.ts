/**
 * The label overlay: HTML text over the canvas, so it stays at full screen
 * resolution however coarsely the scene is rendered.
 *
 * Every node gets a label (its id if it has none) above its top face. A renderer
 * can label anything else, e.g. a link, by giving an object in its drawing a
 * `userData.label` string; the text sits beside the object's position.
 * Labels that would overlap fade out, node labels outlasting the others.
 */
import type { InfraMap } from "@infrastructuremap/core";
import { type Camera, type Object3D, Vector3 } from "three";

/** Departure Mono (SIL OFL 1.1, see `fonts/`), a pixel font drawn for 11px. */
const FONT_URL = new URL("../fonts/departure-mono-latin-400-normal.woff2", import.meta.url).href;
const FAMILY = "infrastructuremap-pixel";
const FADE = "opacity 150ms";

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

interface Label {
  readonly element: HTMLElement;
  /** World position the label belongs to. */
  readonly anchor: Vector3;
  readonly priority: number;
  placed?: boolean;
  /** The spot it is showing in; absent while hidden. */
  spot: number | undefined;
  size?: { readonly width: number; readonly height: number };
  /** Where it was last put. */
  box?: Box;
}

export const createLabelOverlay = (document: Document, redraw: () => void) => {
  const element = document.createElement("div");
  element.style.cssText = "position:absolute;inset:0;overflow:hidden;pointer-events:none";
  let labels: Label[] = [];

  const face = new FontFace(FAMILY, `url("${FONT_URL}")`);
  document.fonts.add(face);
  face.load().then(
    () => {
      for (const label of labels) delete label.size;
      redraw();
    },
    () => {}, // The monospace fallback will do.
  );

  const create = (text: string, anchor: Vector3, priority: number): Label => {
    const span = document.createElement("span");
    span.textContent = text;
    span.style.cssText =
      "position:absolute;top:0;left:0;white-space:nowrap;padding:1px 4px;" +
      `font:11px/14px ${FAMILY},monospace;color:#fff1e8;background:#000c`;
    return { element: span, anchor, priority, spot: undefined };
  };

  return {
    element,

    /** Call when the Map or its drawing changes, then `draw`. */
    update(map: InfraMap, content: Object3D) {
      labels = map.nodes.map(({ id, label, position, size }) => {
        const top = new Vector3(position.x + size.width / 2, position.z + size.height, position.y + size.depth / 2);
        return create(label ?? id, top, 1);
      });
      content.updateMatrixWorld();
      content.traverse((object) => {
        const text: unknown = object.userData.label;
        if (typeof text === "string") labels.push(create(text, object.getWorldPosition(new Vector3()), 0));
      });
      element.replaceChildren(...labels.map((label) => label.element));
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
        const { x, y } = label.anchor.clone().project(camera);
        const spots = (label.priority > 0 ? NODE_SPOTS : OTHER_SPOTS).map(([across, down]) => ({
          ...size,
          left: snap(((x + 1) * width) / 2 + across * size.width),
          top: snap(((1 - y) * height) / 2 + down * size.height),
        }));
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

    dispose() {
      document.fonts.delete(face);
      element.remove();
      labels = [];
    },
  };
};
