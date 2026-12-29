/**
 * The plain shapes, solid and flat, built once for every renderer to paint its own way. Each
 * fills the box from the origin to its size: x right, y up, z towards the front.
 */
import { getEntityType, type Size } from "@mariner/core";
import {
  BoxGeometry,
  type BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  OctahedronGeometry,
  Path,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector2,
} from "three";

const SIDES = 32;

/** Flat faces, not shaded round their edges. */
const faceted = (geometry: BufferGeometry) => {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  flat.computeVertexNormals();
  return flat;
};

const outlined = (corners: readonly (readonly [number, number])[]) => corners.map(([x, y]) => new Vector2(x, y));

/** An upright outline, `[x, y]` corners, pushed from the back to the front. */
const across = (corners: readonly (readonly [number, number])[], depth: number) =>
  new ExtrudeGeometry(new Shape(outlined(corners)), { depth, bevelEnabled: false });

/** Unit shapes are centred on the origin, one unit each way. */
const centred = (geometry: BufferGeometry, { width, depth, height }: Size) =>
  geometry.scale(width, height, depth).translate(width / 2, height / 2, depth / 2);

const SHAPES: Readonly<Record<string, (size: Size) => BufferGeometry>> = {
  square: (size) => centred(new BoxGeometry(1, 1, 1), size),
  rectangle: (size) => centred(new BoxGeometry(1, 1, 1), size),
  sphere: (size) => centred(new SphereGeometry(0.5, SIDES, SIDES / 2), size),
  triangle: ({ width, depth, height }) =>
    across(
      [
        [0, 0],
        [width, 0],
        [width / 2, height],
      ],
      depth,
    ),
  wedge: ({ width, depth, height }) =>
    across(
      [
        [0, 0],
        [width, 0],
        [0, height],
      ],
      depth,
    ),
  diamond: (size) => centred(new OctahedronGeometry(0.5), size),
  cylinder: (size) => centred(new CylinderGeometry(0.5, 0.5, 1, SIDES), size),
  cone: (size) => centred(new ConeGeometry(0.5, 1, SIDES), size),
  // Four sides of a cone, turned to lie square with the grid.
  pyramid: (size) => centred(faceted(new ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4)), size),
  tube: (size) => {
    const ring = new Shape().absarc(0, 0, 0.5, 0, Math.PI * 2, false);
    ring.holes.push(new Path().absarc(0, 0, 0.3, 0, Math.PI * 2, true));
    const wall = new ExtrudeGeometry(ring, { depth: 1, bevelEnabled: false, curveSegments: SIDES });
    return centred(wall.rotateX(-Math.PI / 2).translate(0, -0.5, 0), size);
  },
  torus: ({ width, depth, height }) => {
    const thickness = Math.min(height, width / 2) / 2;
    const hoop = new TorusGeometry(width / 2 - thickness, thickness, 16, 48).rotateX(Math.PI / 2);
    return hoop.scale(1, height / (2 * thickness), depth / width).translate(width / 2, height / 2, depth / 2);
  },
};

/** The geometry of a primitive; nothing for any other type. */
export const primitive = (type: string, size: Size): BufferGeometry | undefined =>
  Object.hasOwn(SHAPES, type) ? SHAPES[type]!(size) : undefined;

/** The parts of a flat shape, each with the Colour role to paint it in; nothing for any other type. */
export const flatParts = (type: string, size: Size): { role: string; geometry: BufferGeometry }[] | undefined =>
  getEntityType(type)
    ?.flat?.(size)
    .parts.map(({ role, outline, hole, from, to }) => {
      const shape = new Shape(outlined(outline));
      if (hole) shape.holes.push(new Path(outlined(hole)));
      // Laid on its back, which leaves its top where the outline was drawn.
      const geometry = new ExtrudeGeometry(shape, { depth: to - from, bevelEnabled: false });
      return { role, geometry: geometry.rotateX(Math.PI / 2).translate(0, to, 0) };
    });
