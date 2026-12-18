/**
 * The label overlay: HTML text over the canvas, so it stays at full screen
 * resolution however coarsely the scene is rendered.
 *
 * Every node gets a label (its id if it has none) above its top face. A renderer
 * can label anything else, e.g. a link, by giving an object in its drawing a
 * `userData.label` string; the text sits just above the object's position.
 * Labels that would overlap fade out, node labels outlasting the others.
 */
import type { InfraMap } from "@infrastructuremap/core";
import { type Camera, type Object3D, Vector3 } from "three";

/** Departure Mono (SIL OFL 1.1, see `fonts/`), a pixel font drawn for 11px. */
const FONT_URL = new URL("../fonts/departure-mono-latin-400-normal.woff2", import.meta.url).href;
const FAMILY = "infrastructuremap-pixel";
const FADE = "opacity 150ms";

export interface LabelBox {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  /** Higher wins a crowded spot. */
  readonly priority: number;
  /** Already on screen, which breaks ties so that labels don't flicker. */
  readonly shown: boolean;
}

/** Which labels to show so that no two overlap. */
export const uncrowded = (boxes: readonly LabelBox[]): boolean[] => {
  const visible = boxes.map(() => false);
  const kept: LabelBox[] = [];
  const ranked = [...boxes.entries()].sort(
    ([, a], [, b]) => b.priority - a.priority || Number(b.shown) - Number(a.shown),
  );
  for (const [index, box] of ranked) {
    const clear = kept.every(
      (other) =>
        box.left >= other.left + other.width ||
        other.left >= box.left + box.width ||
        box.top >= other.top + other.height ||
        other.top >= box.top + box.height,
    );
    if (!clear) continue;
    kept.push(box);
    visible[index] = true;
  }
  return visible;
};

interface Label {
  readonly element: HTMLElement;
  /** World position the label sits above. */
  readonly anchor: Vector3;
  readonly priority: number;
  /** Absent until first placed. */
  shown?: boolean;
  size?: { readonly width: number; readonly height: number };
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
    return { element: span, anchor, priority };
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
      const boxes = labels.map((label) => {
        label.size ??= { width: label.element.offsetWidth, height: label.element.offsetHeight };
        const { x, y } = label.anchor.clone().project(camera);
        return {
          ...label.size,
          left: snap(((x + 1) * width - label.size.width) / 2),
          top: snap(((1 - y) * height) / 2 - label.size.height),
          priority: label.priority,
          shown: label.shown ?? false,
        };
      });
      const visible = uncrowded(boxes);
      labels.forEach((label, index) => {
        const { left, top } = boxes[index]!;
        const { style } = label.element;
        style.transform = `translate(${left}px,${top}px)`;
        // No fade the first time, or a re-parse would blink every label.
        style.transition = label.shown === undefined ? "none" : FADE;
        label.shown = visible[index]!;
        style.opacity = label.shown ? "1" : "0";
      });
    },

    dispose() {
      document.fonts.delete(face);
      element.remove();
      labels = [];
    },
  };
};
