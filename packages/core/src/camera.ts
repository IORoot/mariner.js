/** The camera's geometry, the same for the view layer and every renderer. */
import type { MapNode } from "./map.ts";

/** Screen px per unit at zoom 1. */
export const UNIT_PX = 8;
/** Elevation of the true isometric view (about 35.26°), where the view starts. */
export const TILT = Math.atan(Math.SQRT1_2);
/** How far round the isometric view is from looking along Map y: where `yaw` counts from. */
export const DEFAULT_YAW = Math.PI / 4;

/** The middle of the diagram on the ground, which pan counts from. */
export const diagramMiddle = (nodes: readonly MapNode[]): { x: number; y: number } => {
  const middle = (from: "x" | "y", size: "width" | "depth") =>
    nodes.length
      ? (Math.min(...nodes.map((n) => n.position[from])) +
          Math.max(...nodes.map((n) => n.position[from] + n.size[size]))) /
        2
      : 0;
  return { x: middle("x", "width"), y: middle("y", "depth") };
};
