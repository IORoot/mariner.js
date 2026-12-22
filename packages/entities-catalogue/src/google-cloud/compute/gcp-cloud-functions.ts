import { googleCloudProduct } from "../../cloud.ts";
import { arc, inset } from "../../shapes.ts";
import { picture } from "../../picture.ts";

/** The brackets of a function call, three dots of work between them. */
export const gcpCloudFunctions = googleCloudProduct({
  name: "Cloud Functions",
  height: 9,
  draw(b, p) {
    for (const [x, turn] of [
      [4.8, 180],
      [5.2, 0],
    ] as const) {
      const bracket = [...arc(x, 5, 4.6, turn - 60, turn + 60), ...arc(x, 5, 2.9, turn + 60, turn - 60)];
      b.slab(p.body, bracket, 3, 4.6, "z");
      b.slab(p.white, inset(bracket, 0.45), 2.9, 4.7, "z");
    }
    for (const [i, x] of [3.1, 5, 6.9].entries())
      b.move("throb", [x, 5, 4.4], (dot) => dot.ball(p.light, [x, 5, 4.4], 0.65, { glow: true }), {
        period: 1.4 + i * 0.3,
      });
  },
  voxels(v) {
    picture(v, [0, 4], 2, [
      "..bb..bb..",
      ".bb....bb.",
      "bb......bb",
      "bb.l..l.bb",
      "bb.l..l.bb",
      "bb......bb",
      ".bb....bb.",
      "..bb..bb..",
    ]);
  },
});
