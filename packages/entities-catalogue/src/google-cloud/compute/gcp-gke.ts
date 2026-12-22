import { googleCloudProduct } from "../../cloud.ts";
import { frame } from "../../shapes.ts";

/** The outer cube's corners, and how thick its edges are. */
const [LEFT, RIGHT, BOTTOM, TOP, BACK, FRONT, EDGE] = [1.8, 8.2, 1, 7.9, 0.3, 6.7, 0.9];

/** The line along the middle of the edges round one face. */
const line = ([u0, v0]: readonly [number, number], [u1, v1]: readonly [number, number]) => {
  const square = (by: number): [number, number][] => [
    [u0 + by, v0 + by],
    [u1 - by, v0 + by],
    [u1 - by, v1 - by],
    [u0 + by, v1 - by],
  ];
  return frame(square(0.27), square(EDGE - 0.27));
};

/** A cube held in the open frame of a larger one: a container in its cluster. */
export const gcpGke = googleCloudProduct({
  name: "Google Kubernetes Engine",
  height: 8,
  draw(b, p) {
    for (const x of [LEFT, RIGHT - EDGE])
      for (const z of [BACK, FRONT - EDGE]) b.box(p.body, [x, BOTTOM, z], [x + EDGE, TOP, z + EDGE], { bevel: 0 });
    for (const y of [BOTTOM, TOP - EDGE]) {
      for (const x of [LEFT, RIGHT - EDGE]) b.box(p.body, [x, y, BACK], [x + EDGE, y + EDGE, FRONT], { bevel: 0 });
      for (const z of [BACK, FRONT - EDGE]) b.box(p.body, [LEFT, y, z], [RIGHT, y + EDGE, z + EDGE], { bevel: 0 });
    }
    // White lines keep the frame in sight on ground of its own colour.
    for (const z of [BACK - 0.06, FRONT]) b.slab(p.white, line([LEFT, BOTTOM], [RIGHT, TOP]), z, z + 0.06, "z");
    for (const x of [LEFT - 0.06, RIGHT]) b.slab(p.white, line([BACK, BOTTOM], [FRONT, TOP]), x, x + 0.06, "x");
    b.slab(p.white, line([LEFT, BACK], [RIGHT, FRONT]), TOP, TOP + 0.06, "y");
    b.move(
      "bob",
      [5, 4.4, 3.5],
      (cube) => {
        cube.box(p.light, [3.2, 2.7, 1.7], [6.8, 5.6, 5.3], { bevel: 0 });
        // A pale lid, so that it shows where the ground is the colour of its sides.
        cube.box(p.white, [3.2, 5.6, 1.7], [6.8, 6.1, 5.3], { bevel: 0 });
      },
      { period: 3 },
    );
  },
  voxels(v) {
    v.paint("b", [1, 7], [0, 6], [1, 7], (x, y, z) => {
      const edges = [x === 1 || x === 7, y === 0 || y === 6, z === 1 || z === 7];
      return edges.filter(Boolean).length > 1;
    });
    v.paint("l", [3, 5], [2, 4], [3, 5]);
  },
});
