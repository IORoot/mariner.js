import type { Position } from "@mariner/core";
/**
 * A link as a pair of glass tubes, violet running into the link's colour, with
 * their glow on the board. The plain cable gives the ref and the label's place.
 */
import { atThickness, linkLook, type MapLink, type Theme } from "@mariner/core";
import { cable, drawnAs, outerLook, bodyPath, headOn, headLength } from "@mariner/renderer-three-base";
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  Vector3,
} from "three";
import { violet } from "./parts.ts";

/** Each tube's radius, and how far its middle is from the link's path. */
/** A default tube's radius and how far its middle is from the path, in units: thin and thick scale from it. */
const NORMAL_SIZE: readonly [number, number] = [0.25, 0.38];
/** Radius of the bends, in units. */
const BEND = 1.6;
const DASH = 1.2;
const SIDES = 10;
/** Where the gloss on a tube catches the light. */
const GLINT = new Vector3(-0.25, 0.85, 0.45).normalize();
const WHITE = new Color("#ffffff");

const UP = new Vector3(0, 1, 0);

/** The path moved `by` units to one side (left of the way it runs), with its corners rounded. */
const run = (path: readonly Vector3[], by: number): Vector3[] => {
  const ways = path.slice(1).map((to, i) => to.clone().sub(path[i]!).normalize());
  const flat = ways.map((way) => (Math.abs(way.y) > 0.5 ? undefined : new Vector3().crossVectors(UP, way)));
  // A vertical leg takes its side from the leg before it, or the one after.
  const sides = flat.map(
    (side, i) => side ?? flat.slice(0, i).findLast((s) => s) ?? flat.slice(i).find((s) => s) ?? new Vector3(1, 0, 0),
  );
  const corners = path.map((point, i) => {
    const [a, b] = [sides[Math.max(0, i - 1)]!, sides[Math.min(i, sides.length - 1)]!];
    const miter = a
      .clone()
      .add(b)
      .multiplyScalar(1 / Math.max(0.5, 1 + a.dot(b)));
    return point.clone().addScaledVector(miter, by);
  });
  const out = [corners[0]!];
  for (let i = 1; i < corners.length - 1; i++) {
    const [before, at, after] = [corners[i - 1]!, corners[i]!, corners[i + 1]!];
    const r = Math.min(BEND, at.distanceTo(before) / 2, at.distanceTo(after) / 2);
    const from = at.clone().add(before.clone().sub(at).setLength(r));
    const to = at.clone().add(after.clone().sub(at).setLength(r));
    for (let k = 0; k <= 7; k++) {
      const t = k / 7;
      out.push(
        from
          .clone()
          .multiplyScalar((1 - t) ** 2)
          .addScaledVector(at, 2 * t * (1 - t))
          .addScaledVector(to, t * t),
      );
    }
  }
  out.push(corners.at(-1)!);
  return out.filter((point, i) => i === 0 || point.distanceToSquared(out[i - 1]!) > 1e-6);
};

const length = (points: readonly Vector3[]) => points.slice(1).reduce((sum, p, i) => sum + p.distanceTo(points[i]!), 0);

/** The stretch of `points` between two distances along them. */
const cut = (points: readonly Vector3[], from: number, to: number) => {
  const out: Vector3[] = [];
  let gone = 0;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1]!, points[i]!];
    const step = a.distanceTo(b);
    if (gone + step > from && gone < to) {
      if (!out.length) out.push(a.clone().lerp(b, Math.max(0, (from - gone) / step)));
      out.push(a.clone().lerp(b, Math.min(1, (to - gone) / step)));
    }
    gone += step;
  }
  return out;
};

const triangles = () => {
  const positions: number[] = [];
  const colours: number[] = [];
  return {
    positions,
    add(...corners: (readonly [Vector3, Color])[]) {
      for (const [point, colour] of corners)
        positions.push(point.x, point.y, point.z), colours.push(colour.r, colour.g, colour.b);
    },
    geometry() {
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
      geometry.setAttribute("color", new Float32BufferAttribute(colours, 3));
      return geometry;
    },
  };
};

/** An arrowhead's length at medium, in units. */
const HEAD = 1.9;
/** From an arrowhead's tip to its base: wide enough for its point to show past the pair of tubes. */
export const headOf = (link: MapLink, forward: boolean) => {
  const [radius, apart] = NORMAL_SIZE.map((size) => atThickness(size, linkLook(link).thickness)) as [number, number];
  return headLength(link, HEAD, 1.25 * (radius + apart) * drawnAs(link, "").scale, forward);
};

export const tubes = (link: MapLink, sourceColour: string, shown: Theme): Object3D => {
  const group = cable(link, sourceColour);
  const { colour, scale } = drawnAs(link, sourceColour);
  for (const mesh of group.children.filter((child): child is Mesh => (child as Mesh).isMesh)) {
    mesh.geometry.dispose();
    (mesh.material as MeshBasicMaterial).dispose();
    group.remove(mesh);
  }
  for (const anchor of group.children) anchor.position.y += 0.5;

  const look = linkLook(link);
  const [radius, apart] = NORMAL_SIZE.map((size) => atThickness(size, look.thickness) * scale) as [number, number];
  // Map z is three y; the tubes rest on what the path lies on.
  const raised = ({ x, y, z }: Position) => new Vector3(x, z + radius + 0.03, y);
  const path = link.path.map(raised);
  // The tubes stop at the arrowheads' bases.
  const tubed = bodyPath(link, (forward) => headOf(link, forward), 0).map(raised);
  const main = new Color(colour);
  // A band colour says how busy the line is, so violet must not dilute it. The violet
  // end is the tubes' outer part, so an outline colour recolours it.
  const busy = link.bandwidth?.colour ?? violet(colour);
  const outer = outerLook(link, shown, { colour: busy, opacity: 1 });
  const other = new Color(outer?.colour ?? busy);
  // Shading darkens a colour toward purple, so a chosen outline colour is shown flat.
  const flat = link.outlineStyle?.color !== undefined && outer !== undefined;
  const solid = triangles();
  const glow = triangles();
  const middle = run(path, 0);
  const total = length(middle);
  if (total <= 0) return group;

  const sweep = (points: readonly Vector3[], shade: (t: number) => Color, start: number, whole: number) => {
    let gone = start;
    let previous: (readonly [Vector3, Color])[] | undefined;
    let side = new Vector3();
    points.forEach((point, i) => {
      if (i) gone += point.distanceTo(points[i - 1]!);
      const way = points[Math.min(i + 1, points.length - 1)]!.clone()
        .sub(points[Math.max(0, i - 1)]!)
        .normalize();
      // Carried along from ring to ring, so that the tube never twists.
      side = previous
        ? side.addScaledVector(way, -side.dot(way)).normalize()
        : new Vector3().crossVectors(way, Math.abs(way.y) > 0.9 ? new Vector3(1, 0, 0) : UP).normalize();
      const other2 = new Vector3().crossVectors(way, side);
      const base = shade(gone / whole);
      const ring = Array.from({ length: SIDES + 1 }, (_, k) => {
        const a = (k / SIDES) * Math.PI * 2;
        const normal = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(other2, Math.sin(a));
        const lit = base.clone().multiplyScalar(flat ? 0.97 : 0.72 + 0.34 * Math.max(0, normal.y));
        lit.lerp(WHITE, 0.85 * Math.max(0, normal.dot(GLINT)) ** 14);
        return [point.clone().addScaledVector(normal, radius), lit] as const;
      });
      if (previous) {
        for (let k = 0; k < SIDES; k++)
          solid.add(previous[k]!, ring[k]!, ring[k + 1]!, previous[k]!, ring[k + 1]!, previous[k + 1]!);
      }
      previous = ring;
    });
    // Both ends closed.
    for (const end of [0, points.length - 1]) {
      const cap = shade(end ? 1 : 0)
        .clone()
        .lerp(WHITE, 0.3);
      const forward = points[end ? end : 1]!.clone()
        .sub(points[end ? end - 1 : 0]!)
        .normalize();
      const u = new Vector3().crossVectors(forward, Math.abs(forward.y) > 0.9 ? new Vector3(1, 0, 0) : UP).normalize();
      const v = new Vector3().crossVectors(forward, u);
      const at = (k: number) => {
        const a = (k / SIDES) * Math.PI * 2;
        return [
          points[end]!.clone()
            .addScaledVector(u, Math.cos(a) * radius)
            .addScaledVector(v, Math.sin(a) * radius),
          cap,
        ] as const;
      };
      for (let k = 0; k < SIDES; k++) solid.add([points[end]!, cap], at(k), at(k + 1));
    }
  };

  // With an outline colour the tubes are that colour all along; the default runs from violet into the link colour.
  for (const [side, from, to] of [
    [1, other, flat ? other : main],
    [-1, flat ? other : other.clone().lerp(main, 0.35), flat ? other : main.clone().lerp(other, 0.15)],
  ] as const) {
    const points = run(tubed, side * apart);
    const whole = length(points);
    const shade = (t: number) => from.clone().lerp(to, Math.min(1, t));
    if (look.line !== "dashed") sweep(points, shade, 0, whole);
    else
      for (let at = 0; at < whole; at += 2 * DASH) sweep(cut(points, at, Math.min(at + DASH, whole)), shade, at, whole);
  }

  /** A chunky head with its tip on that end of the link: its shape's triangles, each given depth. */
  const arrow = (forward: boolean) => {
    // A head's length at medium, in units: the same for every thickness.
    const size = headOf(link, forward);
    const shape = forward ? look.endHead : look.startHead;
    const own = forward ? link.endHeadColor : link.startHeadColor;
    const shade = own === undefined ? other.clone().lerp(main, forward ? 1 : 0) : new Color(own);
    const top = shade.clone().lerp(WHITE, 0.12);
    const wall = shade.clone().multiplyScalar(0.62);
    const [low, high] = [-radius, radius + 0.25];
    const head = { shape, length: size, width: size, stem: radius * 2 };
    let triangles = headOn(link.path, forward, head).map((points) => points.map(raised));
    // The plain arrow has a notch in its back.
    if (shape === "arrow") {
      const [tip, left, right] = triangles[0]!;
      const notch = left!.clone().add(right!).multiplyScalar(0.5).lerp(tip!, 0.25);
      triangles = [
        [tip!, left!, notch],
        [tip!, notch, right!],
      ];
    }
    for (const points of triangles) {
      const at = (k: number, lift: number) => points[k % 3]!.clone().addScaledVector(UP, lift);
      solid.add([at(0, high), top], [at(1, high), top], [at(2, high), top]);
      for (let k = 0; k < 3; k++) {
        solid.add(
          [at(k, low), wall],
          [at(k + 1, low), wall],
          [at(k + 1, high), shade],
          [at(k, low), wall],
          [at(k + 1, high), shade],
          [at(k, high), shade],
        );
      }
    }
  };
  if (look.end) arrow(true);
  if (look.start) arrow(false);

  // The glow is the outer part: in the outer colour and opacity, if the Source sets them.
  const outerGlow = outerLook(link, shown, { colour: `#${other.clone().lerp(main, 0.5).getHexString()}`, opacity: 1 });
  // The glow: a ribbon under the pair, clear at its edges.
  const wide = apart + radius + 1;
  const [left, centre, right] = [run(path, wide), middle, run(path, -wide)];
  if (outerGlow && left.length === centre.length && right.length === centre.length) {
    const glowTone = new Color(outerGlow.colour);
    const clear: number[] = [];
    const corner = (points: Vector3[], i: number) => points[i]!.clone().setY(points[i]!.y - radius + 0.02);
    for (let i = 1; i < centre.length; i++) {
      // Only where the link lies flat.
      if (Math.abs(centre[i]!.y - centre[i - 1]!.y) > 0.01) continue;
      for (const edge of [left, right]) {
        const corners = [
          [edge, i - 1, 0],
          [centre, i - 1, 1],
          [centre, i, 1],
          [edge, i - 1, 0],
          [centre, i, 1],
          [edge, i, 0],
        ] as const;
        for (const [points, k, strength] of corners) {
          const point = corner(points, k);
          glow.positions.push(point.x, point.y, point.z);
          clear.push(glowTone.r, glowTone.g, glowTone.b, strength * 0.42 * outerGlow.opacity);
        }
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(glow.positions, 3));
    geometry.setAttribute("color", new Float32BufferAttribute(clear, 4));
    const halo = new Mesh(
      geometry,
      new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide }),
    );
    // Not part of the link to a selection or a pointer.
    halo.userData.pulse = true;
    halo.userData.glow = true;
    halo.raycast = () => {};
    group.add(halo);
  }

  group.add(new Mesh(solid.geometry(), new MeshBasicMaterial({ vertexColors: true, side: DoubleSide })));
  return group;
};
