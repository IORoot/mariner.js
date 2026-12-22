import type { Point } from "@mariner/renderer-three-base/brush";
import { googleCloudProduct } from "../../cloud.ts";
import { sparkle } from "../../shapes.ts";
import { picture } from "../../picture.ts";

const VERTEX: Point = [5, 2.3, 3.7];

/** Two lines meeting at their vertex, and the spark that comes of it. */
export const gcpVertexAi = googleCloudProduct({
  name: "Vertex AI",
  height: 10,
  draw(b, p) {
    for (const end of [
      [1.2, 7.4, 3.7],
      [8.8, 7.4, 3.7],
    ] as const) {
      b.beam(p.body, VERTEX, end, 1.3);
      b.ball(p.body, end, 1.15);
    }
    b.ball(p.body, VERTEX, 1.4);
    b.cylinder(p.white, [5, 2.3, 4.7], 0.8, 0.9, { axis: "z" });
    b.move(
      "throb",
      [5, 7.5, 3.7],
      (spark) => {
        // Crossed, so that it has four points from any side.
        for (const [axis, across, through] of [
          ["z", 5, 3.7],
          ["x", 3.7, 5],
        ] as const) {
          spark.slab(p.white, sparkle(across, 7.5, 2.5), through - 0.2, through + 0.2, axis);
          spark.slab(p.light, sparkle(across, 7.5, 2.35), through - 0.6, through + 0.6, axis);
        }
      },
      { period: 2 },
    );
  },
  voxels(v) {
    picture(v, [0, 4], 2, [
      "....ll....",
      "bb.llll.bb",
      "bb..ll..bb",
      "bb......bb",
      ".bb....bb.",
      ".bb....bb.",
      "..bb..bb..",
      "...bbbb...",
      "...baab...",
    ]);
  },
});
