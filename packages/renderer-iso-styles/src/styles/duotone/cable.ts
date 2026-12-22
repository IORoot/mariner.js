/**
 * A link as a roller conveyor: a dark bed with raised rails, slats across it,
 * round bends and the odd carton. The plain cable gives the ref and the label's place.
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

/** Half the belt's width, in units. */
/** Half a default belt's width, in units: thin and thick scale from it. */
const NORMAL_HALF = 0.8;
/** An arrowhead's length at medium, in units. It does not grow with the belt's width. */
const HEAD = 1.55;
/** A head's base is this many times its tip's distance behind the tip. */
const BASE = 1.7;
/** From an arrowhead's tip to its base: the head is wider than the belt, so that its point shows. */
export const headOf = (link: MapLink, forward: boolean) =>
  headLength(
    link,
    HEAD * BASE,
    atThickness(NORMAL_HALF, linkLook(link).thickness) * drawnAs(link, "").scale * 1.0625,
    forward,
  );
/** How high the belt's top is over the path. */
const LIFT = 0.45;
const BEND = 2;
const SLAT = 0.75;
const DASH = { length: 1.6, gap: 0.9 };
const UP = new Vector3(0, 1, 0);

/** The path with its level corners rounded. */
const rounded = (path: readonly Vector3[]) => {
  const out = [path[0]!];
  for (let i = 1; i < path.length - 1; i++) {
    const [before, at, after] = [path[i - 1]!, path[i]!, path[i + 1]!];
    if (before.y !== at.y || after.y !== at.y) {
      out.push(at);
      continue;
    }
    const r = Math.min(BEND, at.distanceTo(before) / 2, at.distanceTo(after) / 2);
    const from = at.clone().add(before.clone().sub(at).setLength(r));
    const to = at.clone().add(after.clone().sub(at).setLength(r));
    for (let k = 0; k <= 8; k++) {
      const t = k / 8;
      out.push(
        from
          .clone()
          .multiplyScalar((1 - t) ** 2)
          .addScaledVector(at, 2 * t * (1 - t))
          .addScaledVector(to, t * t),
      );
    }
  }
  out.push(path.at(-1)!);
  return out.filter((point, i) => i === 0 || point.distanceToSquared(out[i - 1]!) > 1e-6);
};

export const conveyor = (link: MapLink, sourceColour: string, mark: string, shown: Theme): Object3D => {
  const group = cable(link, sourceColour);
  const { colour, scale } = drawnAs(link, sourceColour);
  for (const mesh of group.children.filter((child): child is Mesh => (child as Mesh).isMesh)) {
    mesh.geometry.dispose();
    (mesh.material as MeshBasicMaterial).dispose();
    group.remove(mesh);
  }
  for (const anchor of group.children) anchor.position.y += 0.6;

  const look = linkLook(link);
  const half = atThickness(NORMAL_HALF, look.thickness) * scale;
  const points = rounded(
    bodyPath(link, (forward) => headOf(link, forward), 0).map(({ x, y, z }) => new Vector3(x, z, y)),
  );
  const starts = [0];
  for (let i = 1; i < points.length; i++) starts.push(starts[i - 1]! + points[i]!.distanceTo(points[i - 1]!));
  const total = starts.at(-1)!;
  if (total <= 0) return group;

  /** The point `distance` along, and the way the belt runs there. */
  const locate = (distance: number) => {
    let i = 1;
    while (i < points.length - 1 && starts[i]! < distance) i++;
    const [a, b] = [points[i - 1]!, points[i]!];
    const way = b.clone().sub(a).normalize();
    const side = new Vector3().crossVectors(UP, way);
    if (side.lengthSq() < 0.1) side.set(1, 0, 0);
    return { at: a.clone().addScaledVector(way, distance - starts[i - 1]!), way, side: side.normalize() };
  };

  /** Triangles painted in their own colours, for one mesh. */
  const triangles = () => {
    const positions: number[] = [];
    const colours: number[] = [];
    const quad = (tone: Color, a: Vector3, b: Vector3, c: Vector3, d: Vector3) => {
      for (const p of [a, b, c, a, c, d]) positions.push(p.x, p.y, p.z), colours.push(tone.r, tone.g, tone.b);
    };
    return { positions, colours, quad };
  };
  const belt = triangles();
  const rails = triangles();
  const quad = belt.quad;

  const bed = new Color(colour);
  const marked = new Color(mark);
  const slat = bed.clone().lerp(marked, 0.16);
  // The rails are the outer part: their top and wall take the connection's outer colour and opacity, if it sets one.
  const outer = outerLook(link, shown, { colour: `#${bed.clone().lerp(marked, 0.34).getHexString()}`, opacity: 1 });
  const railTop =
    outer && (link.outlineStyle?.color === undefined ? bed.clone().lerp(marked, 0.34) : new Color(outer.colour));
  const rail = railTop ?? bed;
  const wall =
    link.outlineStyle?.color === undefined ? bed.clone().multiplyScalar(0.55) : rail.clone().multiplyScalar(0.55);

  /** The belt between two distances along the link. */
  const run = (from: number, to: number) => {
    const stops = [from, ...starts.filter((s) => s > from && s < to), to];
    const corner = (i: number, across: number, up: number, leg: number) => {
      // The side is averaged at a bend, so the belt keeps its width round it.
      const here = locate(leg).side;
      const before = locate(Math.max(0, stops[i]! - 0.01)).side;
      const after = locate(Math.min(total, stops[i]! + 0.01)).side;
      const side = before.dot(after) > 0.3 ? before.add(after).normalize() : here;
      return locate(stops[i]!).at.addScaledVector(side, across).addScaledVector(UP, up);
    };
    for (let i = 1; i < stops.length; i++) {
      const leg = (stops[i - 1]! + stops[i]!) / 2;
      const strip = (tone: Color, a: number, ay: number, b: number, by: number, paint = quad) =>
        paint(tone, corner(i - 1, a, ay, leg), corner(i, a, ay, leg), corner(i, b, by, leg), corner(i - 1, b, by, leg));
      const { way, side } = locate(leg);
      if (Math.abs(way.y) > 0.9) {
        // Up the face of a platform.
        const out = new Vector3().crossVectors(side, UP);
        strip(bed, -half, 0, half, 0);
        for (const k of [-0.05, 0.05]) {
          const shift = out.clone().multiplyScalar(k);
          quad(
            bed,
            corner(i - 1, -half, 0, leg).add(shift),
            corner(i, -half, 0, leg).add(shift),
            corner(i, half, 0, leg).add(shift),
            corner(i - 1, half, 0, leg).add(shift),
          );
        }
        continue;
      }
      strip(bed, -half, LIFT, half, LIFT);
      for (const s of [-1, 1]) {
        strip(rail, s * half, LIFT + 0.14, s * (half - 0.24), LIFT + 0.14, rails.quad);
        strip(wall, s * half, 0.02, s * half, LIFT + 0.14, rails.quad);
      }
    }
    // Both ends closed.
    for (const [distance] of [[from], [to]] as const) {
      const { at, side } = locate(distance);
      const p = (across: number, up: number) => at.clone().addScaledVector(side, across).addScaledVector(UP, up);
      rails.quad(wall, p(-half, 0.02), p(half, 0.02), p(half, LIFT), p(-half, LIFT));
    }
  };

  /** A flat quad on the belt, `long` units along it at `distance`. */
  const across = (tone: Color, distance: number, long: number, wide: number) => {
    const { at, way, side } = locate(distance);
    if (Math.abs(way.y) > 0.5) return;
    const p = (u: number, v: number) =>
      at
        .clone()
        .addScaledVector(way, u)
        .addScaledVector(side, v)
        .addScaledVector(UP, LIFT + 0.04);
    quad(tone, p(-long / 2, -wide), p(long / 2, -wide), p(long / 2, wide), p(-long / 2, wide));
  };

  const stretches: [number, number][] = [];
  if (look.line !== "dashed") stretches.push([0, total]);
  else
    for (let at = 0; at < total; at += DASH.length + DASH.gap) stretches.push([at, Math.min(total, at + DASH.length)]);
  for (const [from, to] of stretches) {
    run(from, to);
    for (let at = from + SLAT / 2; at < to - 0.2; at += SLAT) across(slat, at, 0.3, half - 0.3);
  }

  /** A wide dark head; a plain arrow of the belt's own colour has a bright one painted on it. */
  const arrow = (forward: boolean) => {
    const size = headOf(link, forward);
    const shape = forward ? look.endHead : look.startHead;
    const own = forward ? link.endHeadColor : link.startHeadColor;
    const paint = (tone: Color, length: number, past: number, up: number) => {
      const head = { shape, length, width: (length * 2) / BASE, stem: half, past };
      for (const points of headOn(link.path, forward, head)) {
        const [a, b, c] = points.map(({ x, y, z }) => new Vector3(x, z + up, y));
        quad(tone, a!, b!, c!, a!);
      }
    };
    paint(own === undefined ? bed : new Color(own), size, 0, LIFT + 0.2);
    if (own === undefined && shape === "arrow") paint(marked, size / 2, -size / (2 * BASE), LIFT + 0.24);
  };
  if (look.end) arrow(true);
  if (look.start) arrow(false);

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(belt.positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(belt.colours, 3));
  const mesh = new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }));
  mesh.castShadow = true;
  group.add(mesh);
  if (outer && rails.positions.length) {
    const edging = new BufferGeometry();
    edging.setAttribute("position", new Float32BufferAttribute(rails.positions, 3));
    edging.setAttribute("color", new Float32BufferAttribute(rails.colours, 3));
    group.add(
      new Mesh(
        edging,
        new MeshBasicMaterial({
          vertexColors: true,
          side: DoubleSide,
          opacity: outer.opacity,
          transparent: outer.opacity < 1,
        }),
      ),
    );
  }

  // A carton riding on a long enough link, clear of its label and arrows.
  if (total > 18 && look.line !== "dashed") {
    const { at, way } = locate(total * 0.28);
    if (Math.abs(way.y) < 0.5) {
      const load = new Mesh(cartonGeometry(colour, mark), new MeshBasicMaterial({ vertexColors: true }));
      load.position.copy(at).addScaledVector(UP, LIFT);
      load.rotation.y = Math.atan2(way.x, way.z);
      load.castShadow = true;
      // Not part of the belt to a selection.
      load.userData.pulse = true;
      group.add(load);
    }
  }
  return group;
};

/** A carton with a label on top, its faces toned by hand since it is unlit. */
const cartonGeometry = (colour: string, mark: string) => {
  const positions: number[] = [];
  const colours: number[] = [];
  const box = (tone: string, w: number, y0: number, y1: number, d: number, tones: readonly number[]) => {
    const [x, z] = [w / 2, d / 2];
    const faces = [
      [
        [-x, y1, z],
        [x, y1, z],
        [x, y1, -z],
        [-x, y1, -z],
      ],
      [
        [-x, y0, z],
        [x, y0, z],
        [x, y1, z],
        [-x, y1, z],
      ],
      [
        [x, y0, z],
        [x, y0, -z],
        [x, y1, -z],
        [x, y1, z],
      ],
      [
        [-x, y0, -z],
        [-x, y0, z],
        [-x, y1, z],
        [-x, y1, -z],
      ],
      [
        [x, y0, -z],
        [-x, y0, -z],
        [-x, y1, -z],
        [x, y1, -z],
      ],
    ] as const;
    faces.forEach((face, i) => {
      const paint = new Color(tone).lerp(new Color(mark), tones[i]!);
      for (const k of [0, 1, 2, 0, 2, 3]) positions.push(...face[k]!), colours.push(paint.r, paint.g, paint.b);
    });
  };
  box(colour, 1.3, 0, 1.1, 1.5, [0.14, 0.05, 0, 0.05, 0]);
  box(mark, 0.6, 1.1, 1.13, 0.5, [0, 0, 0, 0, 0]);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colours, 3));
  return geometry;
};
