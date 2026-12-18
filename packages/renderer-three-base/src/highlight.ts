/**
 * Draws the selection over whatever the renderer built, without changing it:
 * lit links are repainted and lit nodes get their edges traced.
 */
import type { Highlight } from "@infrastructuremap/core";
import { EdgesGeometry, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, type Object3D } from "three";
import { refOf } from "./picking.ts";

/** Returns a function that takes the highlight off again. */
export const showHighlight = (
  content: Object3D,
  { nodes, links }: Highlight,
  // The theme's `highlight` role; PICO-8's red for a theme without one.
  colour = "#ff004d",
): (() => void) => {
  const fill = new MeshBasicMaterial({ color: colour });
  const line = new LineBasicMaterial({ color: colour });
  const lit: [Mesh, Mesh | LineSegments][] = [];
  content.traverse((object) => {
    const mesh = object as Mesh;
    const ref = mesh.isMesh ? refOf(mesh) : null;
    if (ref?.kind === "link" && links.has(ref.id)) lit.push([mesh, new Mesh(mesh.geometry, fill)]);
    // Not what is mounted on a node, such as its icons.
    if (ref?.kind === "node" && nodes.has(ref.id) && !(mesh.parent as Mesh).isMesh) lit.push([mesh, new LineSegments(new EdgesGeometry(mesh.geometry), line)]);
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
      if (overlay instanceof LineSegments) overlay.geometry.dispose();
    }
    fill.dispose();
    line.dispose();
  };
};
