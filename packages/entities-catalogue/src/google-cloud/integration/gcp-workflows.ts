import type { Brush } from "@mariner/renderer-three-base/brush";
import { googleCloudProduct } from "../../cloud.ts";
import { picture } from "../../picture.ts";

const WIDE = 3;
const HIGH = 2.3;

/** Three steps going down like stairs, each leading to the next; the one being run is lit. */
export const gcpWorkflows = googleCloudProduct({
  name: "Workflows",
  height: 10,
  draw(b, p) {
    const step = (brush: Brush, x: number, y: number, face: string) => {
      brush.box(p.body, [x, y, 2.4], [x + WIDE, y + HIGH, 5], { bevel: 0.2 });
      brush.box(face, [x + 0.45, y + 0.45, 4.8], [x + WIDE - 0.45, y + HIGH - 0.45, 5.15], { bevel: 0 });
    };
    // Each step's way out: along, then down onto the next.
    for (const [x, y] of [
      [3, 7.8],
      [6.4, 4.7],
    ] as const) {
      b.box(p.body, [x, y, 3.3], [x + 2.2, y + 0.8, 4.1], { bevel: 0 });
      b.box(p.body, [x + 1.4, y - 1.4, 3.3], [x + 2.2, y + 0.8, 4.1], { bevel: 0 });
    }
    // What holds the first two up.
    b.box(p.white, [1.2, 1, 3.2], [2.2, 7.2, 4.2], { bevel: 0 });
    b.box(p.white, [4.5, 1, 3.2], [5.5, 4.2, 4.2], { bevel: 0 });
    step(b, 0.2, 7, p.white);
    step(b, 6.8, 1, p.white);
    b.move("throb", [5, 5.1, 3.7], (running) => step(running, 3.5, 4, p.light), { period: 2 });
  },
  voxels(v) {
    picture(v, [0, 4], 2, [
      "bbb.......",
      "babbb.....",
      "bbb.b.....",
      ".a.bbb....",
      ".a.blbbb..",
      ".a.bbb.b..",
      ".a..a.bbbb",
      ".a..a.baab",
      ".a..a.bbbb",
    ]);
  },
});
