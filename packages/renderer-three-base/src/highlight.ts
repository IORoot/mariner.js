/**
 * Draws the selection over whatever the renderer built, without changing it:
 * lit links are repainted and lit nodes get their edges traced.
 */
import type { Highlight } from "@mariner/core";
import {
  type BufferGeometry,
  DoubleSide,
  EdgesGeometry,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
} from "three";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { refOf } from "./picking.ts";

/** A drawing whose edges are too soft to trace gives a simpler shape as `userData.outline`. */
const outlineOf = (mesh: Mesh) => (mesh.userData.outline as BufferGeometry | undefined) ?? mesh.geometry;

/** Returns a function that takes the highlight off again. */
export const showHighlight = (
  content: Object3D,
  { nodes, links }: Highlight,
  // The theme's `highlight` role; PICO-8's red for a theme without one.
  colour = "#ff004d",
  width = 1,
): (() => void) => {
  // Cables are pulled toward the camera and seen from either side: the repaint must beat that.
  const fill = new MeshBasicMaterial({
    color: colour,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    side: DoubleSide,
  });
  // WebGL lines are 1px; wider ones have to be built out of triangles.
  const line =
    width > 1 ? new LineMaterial({ color: colour, linewidth: width }) : new LineBasicMaterial({ color: colour });
  const trace = (mesh: Mesh) => {
    const edges = new EdgesGeometry(outlineOf(mesh));
    if (!(line instanceof LineMaterial)) return new LineSegments(edges, line);
    const wide = new LineSegments2(new LineSegmentsGeometry().fromEdgesGeometry(edges), line);
    edges.dispose();
    // A mesh to Three, but not something to pick.
    wide.raycast = () => {};
    return wide;
  };
  const lit: [Mesh, Mesh | LineSegments][] = [];
  /** Part of something already traced whole, or mounted on it. */
  const covered = ({ parent }: Object3D): boolean =>
    !!parent && (!!(parent as Mesh).isMesh || !!parent.userData.outline || covered(parent));
  content.traverse((object) => {
    const mesh = object as Mesh;
    // A group with an outline of its own, such as a model, is traced by that.
    const ref = mesh.isMesh || mesh.userData.outline ? refOf(mesh) : null;
    // Traffic keeps its own colour, so it still shows on a lit cable.
    if (ref?.kind === "link" && links.has(ref.id) && !mesh.userData.pulse)
      lit.push([mesh, new Mesh(mesh.geometry, fill)]);
    // Not what is mounted on a node, such as its icons.
    if (ref?.kind === "node" && nodes.has(ref.id) && !covered(mesh) && !mesh.userData.decal)
      lit.push([mesh, trace(mesh)]);
  });
  for (const [mesh, overlay] of lit) {
    // Drawn after what it covers, so it wins at equal depth.
    overlay.renderOrder = 1;
    mesh.add(overlay);
  }

  return () => {
    for (const [mesh, overlay] of lit) {
      mesh.remove(overlay);
      // A link's overlay borrows its mesh's geometry.
      if (overlay.geometry !== mesh.geometry) overlay.geometry.dispose();
    }
    fill.dispose();
    line.dispose();
  };
};
