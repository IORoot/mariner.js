/**
 * A link as a bold flat line with a white casing and large arrowheads. The plain
 * cable gives the ref and the label's place.
 */
import { linkLook, type MapLink, type Position, type Thickness } from "@mariner/core";
import { ARROW_SIZE, beside, cable, drawnAs, headCentres, spotAt } from "@mariner/renderer-three-base";
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, type Object3D } from "three";

const WIDTHS: Record<Thickness, number> = { thin: 0.25, normal: 0.4, thick: 1 };
/** How far the white casing shows each side. */
const CASING = 0.3;
const DASH = [1.3, 1] as const;
const HEAD: Record<Thickness, number> = { thin: 2.4, normal: 2.8, thick: 3.6 };
/** Clear of the node an arrow arrives at. */
const SETBACK = 4.2;

export const line = (link: MapLink, sourceColour: string, background: string): Object3D => {
  const group = cable(link, sourceColour);
  const { colour, scale } = drawnAs(link, sourceColour);
  const look = linkLook(link);
  for (const mesh of group.children.filter((child): child is Mesh => (child as Mesh).isMesh)) {
    mesh.geometry.dispose();
    (mesh.material as MeshBasicMaterial).dispose();
    group.remove(mesh);
  }

  const legs = link.path.slice(1).map((to, i) => {
    const from = link.path[i]!;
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
  const layer = (paint: string, spread: number, lift: number, order: number) => {
    const corners: number[] = [];
    // Map y is three z, and map z is up.
    const vertex = ({ x, y, z }: Position) => corners.push(x, z + lift, y);
    const quad = (a: Position, b: Position, c: Position, d: Position) => [a, b, c, a, c, d].forEach(vertex);
    const half = (WIDTHS[look.thickness] * scale) / 2 + spread;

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

    const arrow = (distance: number, forward: boolean) => {
      const size = HEAD[look.thickness] * ARROW_SIZE[look.arrowSize];
      const way = forward ? 1 : -1;
      const base = spotAt(link.path, distance - way * (size / 2 + spread));
      vertex(spotAt(link.path, distance + way * (size / 2 + spread * 1.8)).at);
      vertex(beside(base, size * 0.55 + spread * 1.6));
      vertex(beside(base, -size * 0.55 - spread * 1.6));
    };
    const centres = headCentres(link, SETBACK, 1.2);
    if (look.end) arrow(centres.end, true);
    if (look.start) arrow(centres.start, false);

    const geometry = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(corners, 3));
    const material = new MeshBasicMaterial({
      color: paint,
      side: DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -order,
      polygonOffsetUnits: -order,
    });
    return new Mesh(geometry, material);
  };

  const casing = layer(background, CASING, 0.02, 1);
  // Not the link itself, to a selection.
  casing.userData.pulse = true;
  group.add(casing, layer(colour, 0, 0.07, 2));
  return group;
};
