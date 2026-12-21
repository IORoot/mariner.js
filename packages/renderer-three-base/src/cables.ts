/**
 * Links as flat cables: ribbons lying on the ground and on platform tops, with
 * vertical legs as two crossed ribbons, so that they show from any side.
 * Unlit, so every renderer shows exactly the colour it asks for.
 */
import { type ArrowSize, linkLook, type MapLink, type Position, type Thickness } from "@mariner/core";
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, Object3D } from "three";
import { metricParts } from "./labels.ts";
import { traffic } from "./traffic.ts";

/** Ribbon widths, in units. Dashed matches solid; thick is twice solid. */
const WIDTHS: Record<Thickness, number> = { thin: 0.12, normal: 0.25, thick: 0.5 };
/** Where a label anchor sits above its cable: where the top of the old voxel cable was. */
const LABEL_LIFT: Record<Thickness, number> = { thin: 0.5, normal: 0.5, thick: 1.25 };
/** How much an arrowhead's size is scaled by the link's `arrowSize`. */
export const ARROW_SIZE: Record<ArrowSize, number> = { small: 0.7, medium: 1, large: 1.4 };
/** Dash and gap length, in units. */
const DASH = 1;
/** An arrowhead's length at medium, in units. It does not grow with the cable's width. */
const ARROW_LENGTH = 1.5;
/**
 * Units from the path's end to the arrowhead's centre. Any closer and a node
 * hides an arrow arriving at whichever of its faces points away from the camera.
 */
const ARROW_SETBACK = 2.5;

interface Leg {
  readonly from: Position;
  /** Unit direction along the leg: one of these is non-zero. */
  readonly dir: Position;
  /** Unit direction across the leg, in the plane the cable is drawn in. */
  readonly across: Position;
  readonly vertical: boolean;
  readonly length: number;
}

const legs = (path: readonly Position[]): Leg[] =>
  path.slice(1).map((to, index) => {
    const from = path[index]!;
    const dx = Math.sign(to.x - from.x);
    const dy = Math.sign(to.y - from.y);
    const dz = Math.sign(to.z - from.z);
    const vertical = dz !== 0;
    return {
      from,
      dir: { x: dx, y: dy, z: dz },
      across: vertical ? { x: 1, y: 0, z: 0 } : { x: -dy, y: dx, z: 0 },
      vertical,
      length: Math.abs(to.x - from.x) + Math.abs(to.y - from.y) + Math.abs(to.z - from.z),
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

/** A point on a path, with the unit direction and the across direction of the leg it is on. */
export interface Spot {
  readonly at: Position;
  readonly dir: Position;
  readonly across: Position;
}

/** The spot `distance` along a path. Past either end it runs on along the nearest leg. */
export const spotAt = (path: readonly Position[], distance: number): Spot => {
  const { leg, along } = locate(legs(path), distance);
  return { at: plot(leg.from, leg.dir, along, leg.across, 0), dir: leg.dir, across: leg.across };
};

/**
 * The three corners of an arrowhead, `size` long and `width` across, centred `distance`
 * along the path. It points out of the line at the end it is for, along the leg the path
 * ends on (or starts on), so a head near a corner keeps its direction.
 */
export const headCorners = (
  path: readonly Position[],
  distance: number,
  forward: boolean,
  size: number,
  width: number,
): [Position, Position, Position] => {
  const route = legs(path);
  const end = forward ? route[route.length - 1]! : route[0]!;
  const way = forward ? 1 : -1;
  const out = { x: way * end.dir.x, y: way * end.dir.y, z: way * end.dir.z };
  const { at } = spotAt(path, distance);
  return [
    plot(at, out, size / 2, end.across, 0),
    plot(at, out, -size / 2, end.across, width / 2),
    plot(at, out, -size / 2, end.across, -width / 2),
  ];
};

/**
 * Where a link's arrowheads are centred, as distances along its path. An end on the
 * ground puts its arrowhead `loose` units in, and an end on a node `attached` units in,
 * clamped to a third of the path so a short link keeps both.
 */
export const headCentres = (link: MapLink, attached: number, loose: number) => {
  const total = legs(link.path).reduce((sum, leg) => sum + leg.length, 0);
  const gap = Math.min(attached, total / 3);
  const near = Math.min(loose, gap);
  return {
    start: link.from === undefined ? near : gap,
    end: total - (link.to === undefined ? near : gap),
  };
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
  const width = WIDTHS[look.thickness] * scale;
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
  for (const leg of route) {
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

  /** A flat arrowhead centred `distance` along the path, pointing out of the line at that end. */
  const arrowAt = (distance: number, forward: boolean) => {
    const size = ARROW_LENGTH * ARROW_SIZE[look.arrowSize];
    for (const corner of headCorners(path, distance, forward, size, size)) vertex(corner);
  };
  const centres = headCentres(link, ARROW_SETBACK, ARROW_LENGTH / 2);
  if (look.end) arrowAt(centres.end, true);
  if (look.start) arrowAt(centres.start, false);

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(corners, 3));
  group.add(new Mesh(geometry, material));

  const moving = pulse !== undefined && traffic(link, { kind: "pulses", colour: pulse });
  if (moving) group.add(moving);

  if (link.label || parts.length > 0) {
    // The three-base overlay writes the text where this anchor lands on screen.
    const anchor = new Object3D();
    const { leg, along } = locate(route, total / 2);
    const { x, y, z } = plot(leg.from, leg.dir, along, leg.across, 0);
    anchor.position.set(x, z + LABEL_LIFT[look.thickness], y);
    if (link.label) anchor.userData.label = link.label;
    if (parts.length > 0) anchor.userData.parts = parts;
    group.add(anchor);
  }
  return group;
};
