import type { Size } from "@mariner/core";
import { BufferGeometry, Color, Float32BufferAttribute } from "three";

/**
 * A voxel model as compact JSON; 1 voxel = 1 unit. `layers` run bottom up, the
 * rows of a layer back to front (Map y), the characters of a row left to right
 * (Map x). "." is empty and every other character is a key of `colours`, which
 * names a colour role.
 */
export interface VoxelSkin {
  readonly colours: Readonly<Record<string, string>>;
  readonly layers: readonly (readonly string[])[];
}

/** An entity type's skin: one model, or for platforms a model made to the node's size. */
export type Skin = VoxelSkin | ((size: Size) => VoxelSkin);

export interface FaceColours {
  readonly top: string;
  /** Faces across the three.js z axis. */
  readonly front: string;
  /** Faces across the three.js x axis. */
  readonly side: string;
}

type Point = readonly [number, number, number];

/** Per face: the neighbour it looks at, its corners (anticlockwise from outside) and which colour it takes. */
const FACES: readonly { normal: Point; corners: readonly Point[]; colour: keyof FaceColours }[] = [
  {
    normal: [1, 0, 0],
    colour: "side",
    corners: [
      [1, 0, 1],
      [1, 0, 0],
      [1, 1, 0],
      [1, 1, 1],
    ],
  },
  {
    normal: [-1, 0, 0],
    colour: "side",
    corners: [
      [0, 0, 0],
      [0, 0, 1],
      [0, 1, 1],
      [0, 1, 0],
    ],
  },
  {
    normal: [0, 0, 1],
    colour: "front",
    corners: [
      [0, 0, 1],
      [1, 0, 1],
      [1, 1, 1],
      [0, 1, 1],
    ],
  },
  {
    normal: [0, 0, -1],
    colour: "front",
    corners: [
      [1, 0, 0],
      [0, 0, 0],
      [0, 1, 0],
      [1, 1, 0],
    ],
  },
  {
    normal: [0, 1, 0],
    colour: "top",
    corners: [
      [0, 1, 1],
      [1, 1, 1],
      [1, 1, 0],
      [0, 1, 0],
    ],
  },
];

/**
 * The visible faces of a voxel model, with vertex colours, in three.js axes
 * from the model's minimum corner. Bottom faces are never seen and are left out.
 */
export const voxelGeometry = ({ layers }: VoxelSkin, colourOf: (key: string) => FaceColours): BufferGeometry => {
  // Asked once a key: a large platform has thousands of voxels in a few colours.
  const paints = new Map(
    [...new Set(layers.flat().join(""))]
      .filter((key) => key !== ".")
      .map((key) => {
        const { top, front, side } = colourOf(key);
        return [key, { top: new Color(top), front: new Color(front), side: new Color(side) }];
      }),
  );
  const at = (x: number, y: number, z: number) => layers[y]?.[z]?.[x] ?? ".";
  const positions: number[] = [];
  const colours: number[] = [];
  const indices: number[] = [];

  layers.forEach((layer, y) => {
    layer.forEach((row, z) => {
      [...row].forEach((key, x) => {
        if (key === ".") return;
        const paint = paints.get(key)!;
        for (const { normal, corners, colour } of FACES) {
          if (at(x + normal[0], y + normal[1], z + normal[2]) !== ".") continue;
          const first = positions.length / 3;
          const { r, g, b } = paint[colour];
          for (const [dx, dy, dz] of corners) {
            positions.push(x + dx, y + dy, z + dz);
            colours.push(r, g, b);
          }
          indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
        }
      });
    });
  });

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colours, 3));
  geometry.setIndex(indices);
  return geometry;
};
