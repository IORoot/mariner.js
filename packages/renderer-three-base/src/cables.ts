/**
 * Links as flat cables: ribbons lying on the ground and on platform tops, with
 * vertical legs as two crossed ribbons, so that they show from any side.
 * Unlit, so every renderer shows exactly the colour it asks for.
 */
import { HEAD_FACTORS, headFlat } from "./heads.ts";
import {
  ARROW_SIZE_WORDS,
  type ArrowSize,
  DEFAULT_THICKNESS,
  type HeadShape,
  linkLook,
  type MapLink,
  type Position,
  splitAlpha,
  type Theme,
} from "@mariner/core";
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, Object3D } from "three";
import { metricParts } from "./labels.ts";
import { traffic } from "./traffic.ts";

/** Where a label anchor sits above its cable: where the top of the old voxel cable was. */
const labelLift = (thickness: number) => (thickness > DEFAULT_THICKNESS ? 1.25 : 0.5);
/** How much an arrowhead's size is scaled by its `arrowSize`, against the legacy medium head. */
export const arrowScale = (size: ArrowSize): number => size / ARROW_SIZE_WORDS.medium;
/** Dash and gap length, in units. */
const DASH = 1;
/** An arrowhead's length at medium, in units. It does not grow with the cable's width. */
export const ARROW_LENGTH = 1.5;

interface Leg {
  readonly from: Position;
  /** Unit direction along the leg. */
  readonly dir: Position;
  /** Unit direction across the leg, in the plane the cable is drawn in. */
  readonly across: Position;
  readonly vertical: boolean;
  readonly length: number;
}

/**
 * Each leg of a path, with a unit direction and its true length. A leg may run diagonally
 * on the ground, so its length is the straight distance, not the steps along each axis.
 */
const legs = (path: readonly Position[]): Leg[] =>
  path.slice(1).map((to, index) => {
    const from = path[index]!;
    const [dx, dy, dz] = [to.x - from.x, to.y - from.y, to.z - from.z];
    const length = Math.hypot(dx, dy, dz);
    const [ux, uy, uz] = length > 0 ? [dx / length, dy / length, dz / length] : [0, 0, 0];
    const vertical = dz !== 0;
    return {
      from,
      dir: { x: ux, y: uy, z: uz },
      across: vertical ? { x: 1, y: 0, z: 0 } : { x: -uy, y: ux, z: 0 },
      vertical,
      length,
    };
  });

/** The point `origin + u * a + v * b`. */
const plot = (origin: Position, u: Position, a: number, v: Position, b: number): Position => ({
  x: origin.x + u.x * a + v.x * b,
  y: origin.y + u.y * a + v.y * b,
  z: origin.z + u.z * a + v.z * b,
});

/**
 * The leg holding the point `distance` along the path, and how far into that leg it is.
 * Past the last leg's end it stays on that leg, running on past its end.
 */
const locate = (path: Leg[], distance: number) => {
  let left = distance;
  for (const leg of path) {
    if (left <= leg.length) return { leg, along: left };
    left -= leg.length;
  }
  const last = path[path.length - 1]!;
  return { leg: last, along: last.length + left };
};

/** A point on a path, with the unit direction and the across direction there. */
export interface Spot {
  readonly at: Position;
  readonly dir: Position;
  readonly across: Position;
}

/**
 * An end of a path, pointing out of the line: the far end if `forward`, else the start. The
 * direction is that of the nearest flat leg, so a step up to a platform does not tip a head over.
 */
const pathEnd = (path: readonly Position[], forward: boolean): Spot => {
  const route = legs(path).filter(({ length }) => length > 0);
  if (forward) route.reverse();
  const leg = route.find(({ vertical }) => !vertical) ?? route[0];
  const way = forward ? 1 : -1;
  const dir = leg?.dir ?? { x: 1, y: 0, z: 0 };
  return {
    at: forward ? path[path.length - 1]! : path[0]!,
    dir: { x: way * dir.x, y: way * dir.y, z: way * dir.z },
    across: leg?.across ?? { x: 0, y: 1, z: 0 },
  };
};

/** How the triangles of a head lie on the map: one end of a path, a shape and its sizes. */
export interface Head {
  readonly shape: HeadShape;
  /** A plain arrow's length and width, in units, which the shape scales. */
  readonly length: number;
  readonly width: number;
  /** The line's width, which a head's stem takes. */
  readonly stem: number;
  /** How thick outlines and bars are; if absent, near the line's own weight, in proportion to `length`. */
  readonly stroke?: number;
  /** Units the tip reaches beyond the end, for an outline round the head. */
  readonly past?: number;
}

/**
 * The triangles of the head on one end of a path, on the map: the far end if `forward`, else the
 * start. Its tip is on the end.
 */
export const headOn = (
  path: readonly Position[],
  forward: boolean,
  { shape, length, width, stem, stroke = Math.max(length * 0.16, Math.min(stem, length * 0.26)), past = 0 }: Head,
): Position[][] => {
  const { at, dir, across } = pathEnd(path, forward);
  return headFlat(shape, length, width, stroke, stem).map((triangle) =>
    triangle.map(([u, v]) => plot(at, dir, past - u, across, v)),
  );
};

/** `link` with its head colours as hex, for renderers to draw with: a name takes the theme's colour. */
export const paintedHeads = (link: MapLink, theme: Theme): MapLink => {
  const hex = (colour: string) => {
    const [named] = splitAlpha(colour);
    return named === undefined ? colour : (theme.palette[named] ?? named);
  };
  return {
    ...link,
    ...(link.startHeadColor && { startHeadColor: hex(link.startHeadColor) }),
    ...(link.endHeadColor && { endHeadColor: hex(link.endHeadColor) }),
  };
};

/** `path` with up to `by` units taken off its far end, never more than its last leg. */
const trimmed = (path: readonly Position[], by: number): Position[] => {
  const leg = legs(path).at(-1)!;
  const kept = path.slice(0, -1);
  if (by >= leg.length && kept.length > 1) return kept;
  return [...kept, plot(leg.from, leg.dir, Math.max(0, leg.length - by), leg.across, 0)];
};

/** A link's line width, in units, as the plain cable draws it. */
const widthOf = (link: MapLink) => linkLook(link).thickness * drawnAs(link, "").scale;

/**
 * An arrowhead's length from tip to base, in units, for the far end if `forward`, else the start: `head` at the medium arrow size, and never
 * less than twice the `width` of the line, or the line's blunt end would hide the point.
 */
export const headLength = (link: MapLink, head = ARROW_LENGTH, width = widthOf(link), forward = true): number => {
  const look = linkLook(link);
  return Math.max(head * arrowScale(forward ? look.endSize : look.startSize), width * 2);
};

/**
 * A link's path as far as its line is drawn: short of each end with an arrowhead, so that nothing
 * pokes past the point. `back` is from the tip to the head's base, for each end. `overhang` is how far the line's
 * own end cap reaches past its path. Whatever is drawn along a line, traffic too, follows this.
 */
export const bodyPath = (
  link: MapLink,
  back: (forward: boolean) => number = (forward) => headLength(link, ARROW_LENGTH, undefined, forward),
  overhang = widthOf(link) / 2,
): readonly Position[] => {
  const look = linkLook(link);
  const total = legs(link.path).reduce((sum, leg) => sum + leg.length, 0);
  // Never the whole line, however short it is.
  const by = (shape: HeadShape, forward: boolean) =>
    Math.min(back(forward) * HEAD_FACTORS[shape].length + overhang, total / 2 - 0.01);
  if (total <= 0.02) return link.path;
  let path = link.path;
  if (look.end) path = trimmed(path, by(look.endHead, true));
  if (look.start) path = trimmed([...path].reverse(), by(look.startHead, false)).reverse();
  return path;
};

/**
 * How a link's live bandwidth says to draw its line: in the colour of its band, or grey once stale,
 * and wider the busier way is, up to twice as wide at 100 %. `colour` is the line's own.
 */
export const drawnAs = (
  { bandwidth }: MapLink,
  colour: string,
): { readonly colour: string; readonly scale: number } => ({
  colour: bandwidth?.colour ?? colour,
  scale: 1 + Math.min(Math.max(bandwidth?.up ?? 0, bandwidth?.down ?? 0, 0), 100) / 100,
});

/** A renderer's outer part of a line: its colour as CSS hex, and how solid it is. */
export interface OuterLook {
  readonly colour: string;
  readonly opacity: number;
}

/**
 * A link's outer part, as the renderer draws it: the Source's `outline-color` and `outline-opacity`, else the
 * renderer's own `fallback`. Absent for `outline: none`, which leaves the outer part out.
 */
export const outerLook = (link: MapLink, theme: Theme, fallback: OuterLook): OuterLook | undefined => {
  if (link.outline === "none") return undefined;
  const { color, opacity } = link.outlineStyle ?? {};
  if (color === undefined) return { colour: fallback.colour, opacity: opacity ?? fallback.opacity };
  const [named, own] = splitAlpha(color);
  return { colour: named === undefined ? fallback.colour : (theme.palette[named] ?? named), opacity: opacity ?? own };
};

/** How far a line's edge reaches past each side of its line, in units. */
const EDGE_UNITS = 0.1;

/**
 * A flat edge along a line, just wider than it and under it, in the outer part's look. For a renderer whose
 * line is a plain flat cable: the edge is part of the line, not a separate border drawn over it.
 */
export const edgeRibbon = (link: MapLink, outer: OuterLook): Object3D => {
  // Only the line's shape is copied: no label, live metrics or outline of its own.
  const {
    label: _label,
    live: _live,
    outlineStyle: _style,
    startHeadColor: _start,
    endHeadColor: _end,
    ...line
  } = link;
  const ribbon = cable({ ...line, thickness: linkLook(link).thickness + 2 * EDGE_UNITS }, outer.colour);
  const material = new MeshBasicMaterial({
    color: outer.colour,
    opacity: outer.opacity,
    transparent: outer.opacity < 1,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    side: DoubleSide,
  });
  ribbon.traverse((part) => {
    if (part instanceof Mesh) {
      (part.material as MeshBasicMaterial).dispose();
      part.material = material;
    }
  });
  return ribbon;
};

/** `colour` is CSS hex. With a `pulse` colour, a link with arrows carries traffic. */
export const cable = (link: MapLink, sourceColour: string, pulse?: string): Object3D => {
  const { id, path } = link;
  const look = linkLook(link);
  const { colour, scale } = drawnAs(link, sourceColour);
  const parts = metricParts(link.live);
  const group = new Group();
  group.userData.ref = { kind: "link", id };
  const material = new MeshBasicMaterial({
    color: colour,
    // Pull the flat cable toward the camera so it never z-fights the floor it lies on.
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    side: DoubleSide,
  });
  // A ribbon is as wide as its thickness, in units: dashed matches solid.
  const width = look.thickness * scale;
  const half = width / 2;
  const route = legs(path);
  const total = route.reduce((sum, leg) => sum + leg.length, 0);

  // Every triangle of the cable, in three.js axes (map y is up the screen, map z is three y).
  const corners: number[] = [];
  const vertex = ({ x, y, z }: Position) => corners.push(x, z, y);
  const quad = (a: Position, b: Position, c: Position, d: Position) => {
    for (const p of [a, b, c, a, c, d]) vertex(p);
  };

  /** A stretch of one leg between two distances along it, widened at the ends so corners close. */
  const ribbon = (leg: Leg, start: number, end: number, overlap: number) => {
    strip(leg, leg.across, start, end, overlap);
    if (leg.vertical) strip(leg, { x: 0, y: 1, z: 0 }, start, end, overlap);
  };
  const strip = ({ from, dir }: Leg, across: Position, start: number, end: number, overlap: number) => {
    const [s0, s1] = [start - overlap, end + overlap];
    quad(
      plot(from, dir, s0, across, half),
      plot(from, dir, s1, across, half),
      plot(from, dir, s1, across, -half),
      plot(from, dir, s0, across, -half),
    );
  };

  let travelled = 0;
  const body = bodyPath(link);
  for (const leg of legs(body)) {
    // Ends widen by half a width so corners close; a vertical ribbon must not poke above its platform.
    if (look.line !== "dashed") ribbon(leg, 0, leg.length, leg.vertical ? 0 : half);
    else {
      // Dashes are measured along the whole path, so they carry round corners.
      for (let at = -(travelled % (2 * DASH)); at < leg.length; at += 2 * DASH) {
        const [start, end] = [Math.max(at, 0), Math.min(at + DASH, leg.length)];
        if (end > start) ribbon(leg, start, end, 0);
      }
    }
    travelled += leg.length;
  }

  /** Heads of the line's own colour join its mesh; one with a colour of its own is a mesh apart. */
  const painted: Mesh[] = [];
  const headAt = (forward: boolean) => {
    const size = headLength(link, ARROW_LENGTH, undefined, forward);
    const own = forward ? link.endHeadColor : link.startHeadColor;
    const shape = forward ? look.endHead : look.startHead;
    const points = headOn(path, forward, { shape, length: size, width: size, stem: width }).flat();
    if (own === undefined) return void points.forEach(vertex);
    const tinted = material.clone();
    tinted.color.set(own);
    const shaped = new BufferGeometry().setAttribute(
      "position",
      new Float32BufferAttribute(
        points.flatMap(({ x, y, z }) => [x, z, y]),
        3,
      ),
    );
    painted.push(new Mesh(shaped, tinted));
  };
  if (look.end) headAt(true);
  if (look.start) headAt(false);

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(corners, 3));
  group.add(new Mesh(geometry, material), ...painted);

  const moving = pulse !== undefined && traffic({ ...link, path: body }, { kind: "pulses", colour: pulse });
  if (moving) group.add(moving);

  if (link.label || parts.length > 0) {
    // The three-base overlay writes the text where this anchor lands on screen.
    const anchor = new Object3D();
    const { leg, along } = locate(route, total / 2);
    const { x, y, z } = plot(leg.from, leg.dir, along, leg.across, 0);
    anchor.position.set(x, z + labelLift(look.thickness), y);
    if (link.label) anchor.userData.label = link.label;
    if (parts.length > 0) anchor.userData.parts = parts;
    group.add(anchor);
  }
  return group;
};
