/**
 * A link as a bold flat line with a white casing and large arrowheads. The plain
 * cable gives the ref and the label's place.
 */
import { atThickness, linkLook, type MapLink, type Position } from "@mariner/core";
import { bodyPath, cable, drawnAs, headOn, headLength, type OuterLook } from "@mariner/renderer-three-base";
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, type Object3D } from "three";

/** A default line's width, in units: thin and thick scale from it. */
const NORMAL = 0.4;
/** How far the white casing shows each side. */
const CASING = 0.3;
const DASH = [1.3, 1] as const;
/** An arrowhead's length at medium, in units. It does not grow with the line's thickness. */
const HEAD = 2.8;
/** From an arrowhead's tip to its base. */
export const headOf = (link: MapLink, forward: boolean) =>
  headLength(link, HEAD, atThickness(NORMAL, linkLook(link).thickness) * drawnAs(link, "").scale, forward);

/** The casing is the outer part: in `outer`'s colour and opacity, or left out when `outer` is absent. */
export const line = (link: MapLink, sourceColour: string, outer: OuterLook | undefined): Object3D => {
  const group = cable(link, sourceColour);
  const { colour, scale } = drawnAs(link, sourceColour);
  const look = linkLook(link);
  for (const mesh of group.children.filter((child): child is Mesh => (child as Mesh).isMesh)) {
    mesh.geometry.dispose();
    (mesh.material as MeshBasicMaterial).dispose();
    group.remove(mesh);
  }

  const body = bodyPath(link, (forward) => headOf(link, forward), (atThickness(NORMAL, look.thickness) * scale) / 2);
  const legs = body.slice(1).map((to, i) => {
    const from = body[i]!;
    const d = { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z };
    const length = Math.hypot(d.x, d.y, d.z);
    const dir = { x: d.x / (length || 1), y: d.y / (length || 1), z: d.z / (length || 1) };
    const vertical = Math.abs(dir.z) > 0.5;
    return { from, dir, length, vertical, across: vertical ? { x: 1, y: 0, z: 0 } : { x: -dir.y, y: dir.x, z: 0 } };
  });
  const total = legs.reduce((sum, leg) => sum + leg.length, 0);
  if (total <= 0) return group;

  const plot = ({ from, dir, across }: (typeof legs)[number], along: number, side: number): Position => ({
    x: from.x + dir.x * along + across.x * side,
    y: from.y + dir.y * along + across.y * side,
    z: from.z + dir.z * along + across.z * side,
  });

  /** The line and its arrows, `spread` units wider all round, `lift` above the path. */
  const layer = (paint: string, spread: number, lift: number, order: number, opacity = 1) => {
    const corners: number[] = [];
    // Map y is three z, and map z is up.
    const vertex = ({ x, y, z }: Position) => corners.push(x, z + lift, y);
    const quad = (a: Position, b: Position, c: Position, d: Position) => [a, b, c, a, c, d].forEach(vertex);
    const half = (atThickness(NORMAL, look.thickness) * scale) / 2 + spread;

    let travelled = 0;
    for (const leg of legs) {
      const ribbon = (start: number, end: number) => {
        quad(plot(leg, start, half), plot(leg, end, half), plot(leg, end, -half), plot(leg, start, -half));
        if (!leg.vertical) return;
        const other = (along: number, side: number) => ({ ...plot(leg, along, 0), y: plot(leg, along, 0).y + side });
        quad(other(start, half), other(end, half), other(end, -half), other(start, -half));
      };
      if (look.line !== "dashed") {
        const overlap = leg.vertical ? 0 : half;
        ribbon(-overlap, leg.length + overlap);
      } else {
        const [on, off] = DASH;
        for (let at = -(travelled % (on + off)); at < leg.length; at += on + off) {
          const [start, end] = [Math.max(at, 0), Math.min(at + on, leg.length)];
          if (end > start) ribbon(start - spread, end + spread);
        }
      }
      travelled += leg.length;
    }

    /** Heads painted unlike the line, by colour. */
    const painted = new Map<string, number[]>();
    const arrow = (forward: boolean) => {
      const size = headOf(link, forward);
      const shape = forward ? look.endHead : look.startHead;
      const own = spread ? undefined : forward ? link.endHeadColor : link.startHeadColor;
      const into = own === undefined ? corners : (painted.get(own) ?? painted.set(own, []).get(own)!);
      const put = ({ x, y, z }: Position) => into.push(x, z + lift, y);
      const head = { shape, length: size, width: size * 1.1, stem: half * 2 - spread * 2 };
      if (!spread) return headOn(link.path, forward, head).flat().forEach(put);
      // The casing round a plain arrow is a bigger arrow, reaching `spread` past the point.
      if (shape === "arrow") {
        const grown = { ...head, length: size + spread * 2, width: size * 1.1 + spread * 3.2, past: spread };
        return headOn(link.path, forward, grown).flat().forEach(put);
      }
      // Round any other shape, it is the shape again, nudged every way.
      for (let k = 0; k < 8; k++) {
        const [dx, dy] = [Math.cos((k / 4) * Math.PI) * spread, Math.sin((k / 4) * Math.PI) * spread];
        for (const { x, y, z } of headOn(link.path, forward, head).flat()) put({ x: x + dx, y: y + dy, z });
      }
    };
    if (look.end) arrow(true);
    if (look.start) arrow(false);

    const meshOf = (at: number[], tone: string) => {
      const geometry = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(at, 3));
      const material = new MeshBasicMaterial({
        color: tone,
        opacity,
        transparent: opacity < 1,
        side: DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -order,
        polygonOffsetUnits: -order,
      });
      return new Mesh(geometry, material);
    };
    return [meshOf(corners, paint), ...[...painted].map(([tone, at]) => meshOf(at, tone))];
  };

  const parts = outer ? layer(outer.colour, CASING, 0.02, 1, outer.opacity) : [];
  // The casing is not the link itself, to a selection.
  for (const casing of parts) casing.userData.pulse = true;
  group.add(...parts, ...layer(colour, 0, 0.07, 2));
  return group;
};
