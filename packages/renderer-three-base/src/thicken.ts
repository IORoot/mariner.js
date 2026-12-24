/**
 * Lines, dots and hatching are sized in rendered pixels, so a picture with more of those to the CSS px
 * than the screen has would draw them finer. This makes them as much larger.
 */
import {
  type BufferGeometry,
  type LineBasicMaterial,
  type LineSegments,
  type Material,
  type Mesh,
  type Object3D,
  type PointsMaterial,
  ShaderMaterial,
} from "three";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";

/** Returns a function that puts everything back. A shader that counts pixels has a `pixel` uniform to say how large one is. */
export const thicken = (scene: Object3D, by: number): (() => void) => {
  if (by === 1) return () => {};
  const undo: (() => void)[] = [];
  const materials = new Set<Material>();
  const thin: LineSegments<BufferGeometry, LineBasicMaterial>[] = [];
  scene.traverseVisible((object) => {
    for (const material of [(object as Mesh).material ?? []].flat()) materials.add(material);
    if ((object as LineSegments).isLineSegments) thin.push(object as (typeof thin)[number]);
  });
  // WebGL lines are 1px whatever they ask for, so wider ones are built out of triangles in their place.
  for (const line of thin) {
    const { color, transparent, opacity, depthWrite } = line.material;
    const material = new LineMaterial({ color: color.getHex(), linewidth: by, transparent, opacity, depthWrite });
    const geometry = new LineSegmentsGeometry().setPositions(
      line.geometry.getAttribute("position").array as Float32Array,
    );
    const wide = new LineSegments2(geometry, material);
    wide.renderOrder = line.renderOrder;
    line.add(wide);
    line.material.visible = false;
    undo.push(() => {
      line.material.visible = true;
      wide.removeFromParent();
      geometry.dispose();
      material.dispose();
    });
  }
  for (const material of materials) {
    // Counted for each rendered px too: without it, wider lines sink into the faces beside them.
    const { polygonOffsetFactor } = material;
    material.polygonOffsetFactor = polygonOffsetFactor * by;
    undo.push(() => (material.polygonOffsetFactor = polygonOffsetFactor));
    if (material instanceof LineMaterial) {
      const { linewidth } = material;
      material.linewidth = linewidth * by;
      undo.push(() => (material.linewidth = linewidth));
    } else if (material instanceof ShaderMaterial) {
      const { pixel } = material.uniforms;
      if (!pixel) continue;
      pixel.value = by;
      undo.push(() => (pixel.value = 1));
    } else if ((material as PointsMaterial).isPointsMaterial) {
      const points = material as PointsMaterial;
      const { size } = points;
      points.size = size * by;
      undo.push(() => (points.size = size));
    }
  }
  return () => {
    for (const back of undo) back();
  };
};
