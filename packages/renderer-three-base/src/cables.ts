/**
 * Links as flat cables: ribbons lying on the ground and on platform tops, with
 * vertical legs as two crossed ribbons, so that they show from any side.
 * Unlit, so every renderer shows exactly the colour it asks for.
 */
import type { MapLink, Position } from "@infrastructuremap/core";
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, Object3D } from "three";
import type { Animate } from "./clock.ts";

/** Ribbon widths, in units. Dashed matches solid; thick is twice solid. */
const WIDTHS = { solid: 0.25, dashed: 0.25, thick: 0.5 };
/** Where a label anchor sits above its cable: where the top of the old voxel cable was. */
const LABEL_LIFT = { solid: 0.5, dashed: 0.5, thick: 1.25 };
/** Dash and gap length, in units. */
const DASH = 1;
/** Edge of the arrowhead, as a multiple of the cable's width, and its floor. */
const ARROW = { scale: 1.6, least: 1.5 };
/**
 * Units from the path's end to the arrowhead's centre. Any closer and a node
 * hides an arrow arriving at whichever of its faces points away from the camera.
 */
const ARROW_SETBACK = 2.5;
/** Traffic: each pulse's size, the gap from one to the next, and how fast they go, in units (and per second). */
const PULSE = { length: 1, widen: 2, least: 0.6, spacing: 12, speed: 8 };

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

/** The leg holding the point `distance` along the path, and how far into that leg it is. */
const locate = (path: Leg[], distance: number) => {
  let left = distance;
  let leg = path[0]!;
  for (leg of path) {
    if (left <= leg.length) break;
    left -= leg.length;
  }
  return { leg, along: left };
};

/**
 * Short flat pieces of cable that run along it the way its arrows point. Hidden
 * until the clock first moves them, so a still diagram has none.
 */
const traffic = (route: Leg[], total: number, both: boolean, width: number, material: MeshBasicMaterial) => {
  const each = Math.max(1, Math.round(total / PULSE.spacing));
  const gap = total / each;
  const streams = both ? [1, -1] : [1];
  const half = Math.max(PULSE.least, width * PULSE.widen) / 2;

  const corners = new Float32BufferAttribute(streams.length * each * 6 * 3, 3);
  const geometry = new BufferGeometry().setAttribute("position", corners);
  const mesh = new Mesh(geometry, material);
  mesh.userData.pulse = true;
  mesh.visible = false;
  const move = (seconds: number) => {
    mesh.visible = true;
    let next = 0;
    for (const way of streams) {
      for (let i = 0; i < each; i++) {
        const gone = (i * gap + seconds * PULSE.speed) % total;
        const { leg, along } = locate(route, way === 1 ? gone : total - gone);
        const at = (end: number, side: number) => {
          const { x, y, z } = plot(leg.from, leg.dir, along + (end * PULSE.length) / 2, leg.across, side * half);
          corners.setXYZ(next++, x, z, y);
        };
        for (const [end, side] of [[-1, 1], [1, 1], [1, -1], [-1, 1], [1, -1], [-1, -1]] as const) at(end, side);
      }
    }
    corners.needsUpdate = true;
  };
  move(0);
  mesh.visible = false;
  mesh.userData.animate = move satisfies Animate;
  return mesh;
};

/** `colour` is CSS hex. With a `pulse` colour, a link with arrows carries traffic. */
export const cable = ({ id, style, arrows, label, path, to }: MapLink, colour: string, pulse?: string): Object3D => {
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
  const width = WIDTHS[style];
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
    quad(plot(from, dir, s0, across, half), plot(from, dir, s1, across, half), plot(from, dir, s1, across, -half), plot(from, dir, s0, across, -half));
  };

  let travelled = 0;
  for (const leg of route) {
    // Ends widen by half a width so corners close; a vertical ribbon must not poke above its platform.
    if (style !== "dashed") ribbon(leg, 0, leg.length, leg.vertical ? 0 : half);
    else {
      // Dashes are measured along the whole path, so they carry round corners.
      for (let at = -(travelled % (2 * DASH)); at < leg.length; at += 2 * DASH) {
        const [start, end] = [Math.max(at, 0), Math.min(at + DASH, leg.length)];
        if (end > start) ribbon(leg, start, end, 0);
      }
    }
    travelled += leg.length;
  }

  /** A flat arrowhead centred `distance` along the path, pointing forward or back along it. */
  const arrowAt = (distance: number, forward: boolean) => {
    const { leg, along } = locate(route, distance);
    const size = Math.max(ARROW.least, width * ARROW.scale);
    const centre = plot(leg.from, leg.dir, along, leg.across, 0);
    const u = forward ? leg.dir : { x: -leg.dir.x, y: -leg.dir.y, z: -leg.dir.z };
    const tip = plot(centre, u, size / 2, leg.across, 0);
    for (const p of [tip, plot(centre, u, -size / 2, leg.across, size / 2), plot(centre, u, -size / 2, leg.across, -size / 2)]) vertex(p);
  };
  // Nothing stands at a loose end to hide its arrowhead.
  const setback = Math.min(ARROW_SETBACK, total / 3);
  const atEnd = to === undefined ? Math.min(ARROW.least / 2, setback) : setback;
  if (arrows !== "none") arrowAt(total - atEnd, true);
  if (arrows === "both") arrowAt(setback, false);

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(corners, 3));
  group.add(new Mesh(geometry, material));

  if (pulse !== undefined && arrows !== "none" && total > 0) {
    // Above the cable it runs on, and above the repaint of a selected one.
    const above = new MeshBasicMaterial({ color: pulse, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    const moving = traffic(route, total, arrows === "both", width, above);
    moving.renderOrder = 2;
    // Its corners move, but never off the cable: cull it by the cable's bounds, widened.
    geometry.computeBoundingSphere();
    moving.geometry.boundingSphere = geometry.boundingSphere!.clone();
    moving.geometry.boundingSphere.radius += PULSE.length;
    group.add(moving);
  }

  if (label) {
    // The three-base overlay writes the text where this anchor lands on screen.
    const anchor = new Object3D();
    const { leg, along } = locate(route, total / 2);
    const { x, y, z } = plot(leg.from, leg.dir, along, leg.across, 0);
    anchor.position.set(x, z + LABEL_LIFT[style], y);
    anchor.userData.label = label;
    group.add(anchor);
  }
  return group;
};
