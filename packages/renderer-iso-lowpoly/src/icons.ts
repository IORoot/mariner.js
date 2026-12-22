/**
 * Icons on low-poly models: a flat, full-resolution picture just in front of the
 * outermost part of the model under its slot or face. SVG is only ever drawn as
 * an image (see renderer-three-base).
 */
import type { MapIcon, MapNode, Size, Theme } from "@mariner/core";
import { createIconPainter, faceGeometry, facePoint, fitted, type IconRect } from "@mariner/renderer-three-base";
import { CanvasTexture, type Object3D, Raycaster, Vector3 } from "three";

const PIXELS_PER_UNIT = 128;
/** Texture size limit, each side. */
const MAX_PIXELS = 1024;
/** How far in front of the surface an icon is drawn. */
const LIFT = 0.02;
/** Rays each way, looking for the surface under an icon. */
const SAMPLES = 7;
/** How far outside the footprint the rays start. */
const REACH = 10;

const raycaster = new Raycaster();

/** Just outside a face of the footprint's box, `inset` back from it. */
const boxDepth = ({ width, depth, height }: Size, { face, inset = 0 }: IconRect): number => {
  if (face === "left" || face === "back") return inset - LIFT;
  return { top: height, right: width, front: depth }[face] - inset + LIFT;
};

/**
 * How far along its face's axis an icon goes: just outside the first thing met
 * coming in from that face, else the face of the footprint's box. A model that says
 * `iconsUnderGlass` has its glass looked through.
 */
const depthOf = (model: Object3D, { size }: MapNode, rect: IconRect): number => {
  const { face, u, v, width, height } = rect;
  const axis = face === "top" ? 1 : face === "front" || face === "back" ? 2 : 0;
  const high = face === "front" || face === "right" || face === "top";
  const sign = high ? 1 : -1;
  const extent = [size.width, size.height, size.depth][axis]!;
  const start = high ? extent + REACH : -REACH;
  const direction = new Vector3().setComponent(axis, -sign);

  let outermost: number | undefined;
  for (let i = 0; i < SAMPLES; i++) {
    for (let j = 0; j < SAMPLES; j++) {
      const a = u + ((i + 0.5) / SAMPLES) * width;
      const b = v + ((j + 0.5) / SAMPLES) * height;
      const origin = new Vector3(...facePoint(face, size.width, size.depth, a, b, start)).add(model.position);
      raycaster.set(origin, direction);
      const hit = raycaster
        .intersectObject(model)
        .find(({ object }) => !(model.userData.iconsUnderGlass && object.userData.glass));
      if (!hit) continue;
      const depth = hit.point.sub(model.position).getComponent(axis);
      if (outermost === undefined || (depth - outermost) * sign > 0) outermost = depth;
    }
  }
  return outermost === undefined ? boxDepth(size, rect) : outermost + sign * LIFT;
};

export const createLowpolyIcons = () => {
  const painter = createIconPainter({
    material: () => ({ transparent: true, alphaTest: 0.01 }),
    texture(image, { width, height }) {
      const scale = Math.min(PIXELS_PER_UNIT, MAX_PIXELS / Math.max(width, height));
      const texture = new CanvasTexture(fitted(image, Math.round(width * scale), Math.round(height * scale)).canvas);
      // Faces are seen at a slant.
      texture.anisotropy = 8;
      return texture;
    },
  });

  return {
    reset: painter.reset,
    settled: painter.settled,

    /** Adds a node's icons to its model, which is already in its place. A platform is its footprint's box. */
    add(model: Object3D, node: MapNode, isPlatform: boolean, theme: Theme, redraw: () => void) {
      if (!node.icons?.length) return;
      model.updateWorldMatrix(true, true);
      // A part that moves the whole body of a model takes its icons with it.
      const carrier = model.children.find((child) => child.userData.carriesIcons) ?? model;
      const decal = (icon: MapIcon) =>
        painter.mesh(node, icon, isPlatform, theme, redraw, (rect) => {
          const { size } = node;
          // A platform's slab and tiles fill its box, and anything standing on it mustn't lift the icon.
          const depth = isPlatform ? boxDepth(size, rect) : depthOf(model, node, rect);
          const square = { a: rect.u, b: rect.v, width: rect.width, height: rect.height, depth };
          // Built in units from the node's corner, then taken into the model's own space, which may be scaled.
          return faceGeometry(rect, size, [square])
            .translate(model.position.x, model.position.y, model.position.z)
            .applyMatrix4(carrier.matrixWorld.clone().invert());
        });
      // Added only once all are made, so that no icon is taken for the model's surface.
      const decals = node.icons.map(decal).filter((made) => made !== undefined);
      if (decals.length) carrier.add(...decals);
    },
  };
};
