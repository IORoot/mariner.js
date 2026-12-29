/**
 * What an editable view shows on the selected node: a button that turns it a
 * quarter clockwise; on a container or flat text, an arrow on each side that drags it
 * in or out; and on any other object, buttons that make it smaller or bigger.
 * HTML over the canvas, so they stay the same size at any zoom; stable action hooks let hosts restyle them.
 */
import {
  type MarinerMap,
  type MapNode,
  type NodeResize,
  type NodeScale,
  type NodeSide,
  type NodeTurn,
  resizeLimits,
} from "@mariner/core";
import { BufferGeometry, type Camera, Line, LineBasicMaterial, type Object3D, Vector3 } from "three";
import type { Size } from "./export.ts";
import { isFlatShape, isPlatform, isWords } from "./overlaps.ts";

/** Per side: the axis it moves along, which way is outwards, and the middle of its edge as a share of the footprint. */
const SIDES: Record<NodeSide, { readonly x: number; readonly y: number; readonly at: readonly [number, number] }> = {
  left: { x: -1, y: 0, at: [0, 0.5] },
  top: { x: 0, y: -1, at: [0.5, 0] },
  right: { x: 1, y: 0, at: [1, 0.5] },
  bottom: { x: 0, y: 1, at: [0.5, 1] },
};
/** Drawn rather than typed: a font puts its arrow characters where it likes. Centred on 0,0. */
const ICONS = {
  // Three quarters of a circle and its head, moved down to balance the head's overhang.
  turn: '<path transform="translate(0 1.25)" d="M5 0A5 5 0 1 1 0-5M-1-7.5L2-5L-1-2.5"/>',
  smaller: '<path d="M-4.5 0H4.5"/>',
  bigger: '<path d="M-4.5 0H4.5M0-4.5V4.5"/>',
  stretch: '<path d="M-6 0H6M-3-3L-6 0L-3 3M3-3L6 0L3 3"/>',
};
const icon = (paths: string) =>
  `<svg viewBox="-8 -8 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5">${paths}</svg>`;

const SIDE_NAMES = Object.keys(SIDES) as NodeSide[];

/** The ground rectangle of `node` with one side moved `by` units outwards. */
const stretched = ({ position, size }: MapNode, side: NodeSide, by: number) => {
  const { x, y } = SIDES[side];
  return {
    x: position.x + Math.min(0, x) * by,
    y: position.y + Math.min(0, y) * by,
    width: size.width + Math.abs(x) * by,
    depth: size.depth + Math.abs(y) * by,
  };
};

/** Px between an edge and its arrow, and between a node's top and its turn buttons. */
const ARROW_GAP = 18;
const TURN_GAP = 34;
/** Px from the turn button to the ones either side of it. */
const BESIDE = 28;
/** Units each press of those changes an object's width by. */
const STEP = 4;

export interface HandlesOptions {
  readonly document: Document;
  readonly camera: Camera;
  /** The canvas's size in CSS px. */
  size(): Size;
  /** Where the size preview is drawn. */
  readonly scene: Object3D;
  redraw(): void;
  resize(resize: NodeResize): void;
  turn(turn: NodeTurn): void;
  scale(scale: NodeScale): void;
}

export const createHandles = ({ document, camera, size, scene, redraw, resize, turn, scale }: HandlesOptions) => {
  const element = document.createElement("div");
  element.style.cssText = "position:absolute;inset:0;overflow:hidden;pointer-events:none";

  const button = (paths: string, title: string, action: string) => {
    const made = document.createElement("button");
    made.type = "button";
    made.innerHTML = icon(paths);
    made.title = title;
    made.dataset.action = action;
    made.style.cssText =
      "position:absolute;z-index:3;display:none;align-items:center;justify-content:center;box-sizing:border-box;transform:translate(-50%,-50%);width:24px;height:24px;padding:0;border-radius:50%;" +
      "border:1px solid #fff;background:#222c;color:#fff;cursor:pointer;pointer-events:auto;touch-action:none";
    element.append(made);
    return made;
  };
  const turner = button(ICONS.turn, "Turn 90°", "turn");
  const smaller = button(ICONS.smaller, "Smaller", "smaller");
  const bigger = button(ICONS.bigger, "Bigger", "bigger");
  const arrows = Object.fromEntries(
    SIDE_NAMES.map((side) => {
      const arrow = button(ICONS.stretch, "Drag to resize", "resize");
      arrow.style.cursor = "grab";
      return [side, arrow];
    }),
  ) as Record<NodeSide, HTMLButtonElement>;

  let node: MapNode | undefined;
  /** Whether each side moves alone, as a platform's and flat text's do. */
  let sided = false;
  let map: MarinerMap | undefined;
  /** The side being dragged, and how far out. */
  let preview: { side: NodeSide; by: number } | undefined;

  const outline = new Line(new BufferGeometry(), new LineBasicMaterial({ color: "#ffffff", depthTest: false }));
  outline.renderOrder = 10;
  outline.visible = false;
  outline.raycast = () => {};
  scene.add(outline);

  /** Map coordinates to CSS px from the canvas's top left corner. */
  const project = (x: number, y: number, z: number) => {
    const point = new Vector3(x, z, y).project(camera);
    const { width, height } = size();
    return { x: ((point.x + 1) / 2) * width, y: ((1 - point.y) / 2) * height };
  };

  const put = (handle: HTMLElement, { x, y }: { x: number; y: number }) => {
    Object.assign(handle.style, { display: "flex", left: `${x}px`, top: `${y}px` });
  };

  /** Call after every draw: the camera or the selection may have moved. */
  const place = () => {
    for (const handle of [turner, smaller, bigger, ...Object.values(arrows)]) handle.style.display = "none";
    outline.visible = false;
    if (!node) return;
    const { position, size: footprint } = node;
    const rect = preview ? stretched(node, preview.side, preview.by) : { ...position, ...footprint };
    // Text lies flat, whatever height the Map gives it.
    const top = position.z + (isWords(map!, node) ? 0 : footprint.height);
    // The middle is full of contents or words: the button goes over the far corner.
    const middle = sided
      ? project(rect.x, rect.y, top)
      : project(rect.x + rect.width / 2, rect.y + rect.depth / 2, top);
    put(turner, { x: middle.x, y: middle.y - TURN_GAP });
    if (!sided) {
      put(smaller, { x: middle.x - BESIDE, y: middle.y - TURN_GAP });
      put(bigger, { x: middle.x + BESIDE, y: middle.y - TURN_GAP });
      return;
    }

    for (const side of SIDE_NAMES) {
      const { x, y, at } = SIDES[side];
      const [edgeX, edgeY] = [rect.x + rect.width * at[0], rect.y + rect.depth * at[1]];
      const edge = project(edgeX, edgeY, top);
      const beyond = project(edgeX + x, edgeY + y, top);
      const angle = Math.atan2(beyond.y - edge.y, beyond.x - edge.x);
      put(arrows[side], { x: edge.x + Math.cos(angle) * ARROW_GAP, y: edge.y + Math.sin(angle) * ARROW_GAP });
      (arrows[side].firstChild as SVGElement).style.transform = `rotate(${angle}rad)`;
    }
    if (preview) {
      const corners = [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
        [0, 0],
      ] as const;
      outline.geometry.dispose();
      outline.geometry = new BufferGeometry().setFromPoints(
        corners.map(([x, y]) => new Vector3(rect.x + rect.width * x, top, rect.y + rect.depth * y)),
      );
      outline.visible = true;
    }
  };

  for (const side of SIDE_NAMES) {
    const arrow = arrows[side];
    arrow.addEventListener("pointerdown", (down) => {
      if (down.button !== 0 || !node) return;
      down.preventDefault();
      down.stopPropagation();
      arrow.setPointerCapture(down.pointerId);
      const dragged = node;
      const { x, y } = SIDES[side];
      const { position } = dragged;
      const { least, most } = resizeLimits(map!, dragged.id, side);
      const from = project(position.x, position.y, position.z);
      const to = project(position.x + x, position.y + y, position.z);
      /** One unit outwards, on screen. */
      const unit = { x: to.x - from.x, y: to.y - from.y };
      const squared = unit.x ** 2 + unit.y ** 2;
      const gesture = new AbortController();
      const { signal } = gesture;
      const finish = (commit: boolean) => {
        gesture.abort();
        const next = preview;
        preview = undefined;
        redraw();
        if (commit && next?.by) resize({ id: dragged.id, ...next });
      };
      const follow = (move: PointerEvent) => {
        // Looking straight down an axis, it can't be dragged along.
        if (move.pointerId !== down.pointerId || squared < 1) return;
        const units = ((move.clientX - down.clientX) * unit.x + (move.clientY - down.clientY) * unit.y) / squared;
        // Stops where the side meets what is on the platform, or what is beside the text.
        preview = { side, by: Math.min(most, Math.max(least, Math.round(units))) };
        redraw();
      };
      // On the window: Chrome can drop the arrow's capture before the release.
      const host = arrow.ownerDocument.defaultView!;
      host.addEventListener("pointermove", follow, { signal });
      host.addEventListener(
        "pointerup",
        (up) => {
          if (up.pointerId !== down.pointerId) return;
          follow(up);
          finish(true);
        },
        { signal },
      );
      host.addEventListener("pointercancel", (event) => event.pointerId === down.pointerId && finish(false), {
        signal,
      });
    });
  }
  turner.addEventListener("click", () => node && turn({ id: node.id, by: 90 }));
  smaller.addEventListener("click", () => node && scale({ id: node.id, by: -STEP }));
  bigger.addEventListener("click", () => node && scale({ id: node.id, by: STEP }));

  return {
    element,
    place,
    /** The node to put handles on; `undefined` for none. */
    show(next: MarinerMap | undefined, id: string | undefined) {
      map = next;
      node = map?.nodes.find((n) => n.id === id);
      // A collapsed container is a block with no platform to size.
      sided =
        !!node && node.childCount === undefined && [isPlatform, isWords, isFlatShape].some((is) => is(map!, node!));
      preview = undefined;
    },
    dispose() {
      outline.removeFromParent();
      outline.geometry.dispose();
      outline.material.dispose();
      element.remove();
    },
  };
};
