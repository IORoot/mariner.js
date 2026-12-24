/**
 * The grid behind the diagram, drawn on the ground plane (y = 0) as the user
 * set it: straight lines, triangles, dots or pluses at their crossings.
 * Everything here is in ground units, x and z, from which the renderer builds
 * its objects. Spacing is in map units, or in screen px, which stay the same
 * size when the view is zoomed.
 */
import type { BackdropGrid, Camera } from "@mariner/core";
import { basis } from "./controls.ts";

/** Most lines in one direction. A grid finer than this is drawn coarser, not as a blur. */
export const MAX_LINES = 160;

interface Vec2 {
  readonly x: number;
  readonly z: number;
}

/** What the grid is drawn over: the part of the ground the view reaches. */
export interface GridFrame {
  /** Screen px per map unit at this zoom. */
  readonly pxPerUnit: number;
  /** The ground point the view looks at. */
  readonly centre: Vec2;
  /** How far the view reaches from `centre` on the ground, in units. */
  readonly reach: number;
}

const dot = (a: Vec2, b: Vec2) => a.x * b.x + a.z * b.z;
const _unit = (a: Vec2): Vec2 => {
  const length = Math.hypot(a.x, a.z);
  return { x: a.x / length, z: a.z / length };
};
const _scale = (a: Vec2, k: number): Vec2 => ({ x: a.x * k, z: a.z * k });
/** Turned a quarter, so it is at right angles to `a`. */
const perpendicular = (a: Vec2): Vec2 => ({ x: -a.z, z: a.x });

/** The spacing in ground units, from a size in the grid's unit. */
const spacingOf = ({ size, unit }: BackdropGrid, pxPerUnit: number) => (unit === "units" ? size : size / pxPerUnit);

/**
 * Segments (x1, z1, x2, z2, ...) of every line `normal · p = k * spacing` that
 * passes within `reach` of `centre`.
 */
const family = (along: Vec2, normal: Vec2, spacing: number, { centre, reach }: GridFrame): number[] => {
  const out: number[] = [];
  const at = dot(normal, centre);
  for (let k = Math.ceil((at - reach) / spacing); k <= Math.floor((at + reach) / spacing); k++) {
    // The foot of the perpendicular from the centre, then the line through it.
    const offset = k * spacing - at;
    const foot = { x: centre.x + normal.x * offset, z: centre.z + normal.z * offset };
    out.push(foot.x - along.x * reach, foot.z - along.z * reach, foot.x + along.x * reach, foot.z + along.z * reach);
  }
  return out;
};

/** The spacing the grid is drawn at, never finer than `MAX_LINES` across the reach. */
const spacingFor = (grid: BackdropGrid, frame: GridFrame) =>
  Math.max(spacingOf(grid, frame.pxPerUnit), (2 * frame.reach) / MAX_LINES);

/** Square grid lines, along both ground axes. */
const squareLines = (grid: BackdropGrid, frame: GridFrame): number[] => {
  const spacing = spacingFor(grid, frame);
  const xs = { x: 1, z: 0 };
  const zs = { x: 0, z: 1 };
  return [...family(zs, xs, spacing, frame), ...family(xs, zs, spacing, frame)];
};

/** Triangle grid lines: three families at 60 degrees to each other. */
const triangleLines = (grid: BackdropGrid, frame: GridFrame): number[] => {
  const spacing = spacingFor(grid, frame);
  const out: number[] = [];
  for (const degrees of [0, 60, 120]) {
    const angle = (degrees * Math.PI) / 180;
    const normal = { x: Math.cos(angle), z: Math.sin(angle) };
    out.push(...family(perpendicular(normal), normal, spacing, frame));
  }
  return out;
};

/** Points (x, z, x, z, ...) where the square grid's lines cross, within reach of `centre`. */
export const gridDots = (grid: BackdropGrid, frame: GridFrame): number[] => {
  const spacing = spacingFor(grid, frame);
  const { centre, reach } = frame;
  const out: number[] = [];
  for (let i = Math.ceil((centre.x - reach) / spacing); i <= Math.floor((centre.x + reach) / spacing); i++) {
    for (let j = Math.ceil((centre.z - reach) / spacing); j <= Math.floor((centre.z + reach) / spacing); j++) {
      out.push(i * spacing, j * spacing);
    }
  }
  return out;
};

/** A plus at each crossing: two short segments, a quarter of the spacing long each way. */
const crossLines = (grid: BackdropGrid, frame: GridFrame): number[] => {
  const arm = spacingFor(grid, frame) / 8;
  const out: number[] = [];
  const points = gridDots(grid, frame);
  for (let i = 0; i < points.length; i += 2) {
    const x = points[i]!;
    const z = points[i + 1]!;
    out.push(x - arm, z, x + arm, z, x, z - arm, x, z + arm);
  }
  return out;
};

/** Line segments (x1, z1, x2, z2, ...) of the grid, for the line-based kinds. */
export const gridLines = (grid: BackdropGrid, frame: GridFrame): number[] => {
  if (grid.kind === "triangle") return triangleLines(grid, frame);
  if (grid.kind === "cross") return crossLines(grid, frame);
  return squareLines(grid, frame);
};

/** The ground's reach from `centre`, given the half size of the view in units and how steeply it looks down. */
export const reachOf = (halfWidth: number, halfHeight: number, camera: Camera): number => {
  const { back } = basis(camera);
  // A screen unit covers 1 / sin(tilt) units of ground in depth, so a flat view reaches further.
  return (Math.hypot(halfWidth, halfHeight) / Math.max(0.25, Math.abs(back.y))) * 1.2;
};
