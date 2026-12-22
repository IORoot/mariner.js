import { googleCloudProduct } from "../../cloud.ts";
import { arc, hexagon, inset } from "../../shapes.ts";
import { picture } from "../../picture.ts";
import { drum, drumVoxels, LID } from "./drum.ts";

/** Upright, its jaws open at the top. */
const SPANNER: [number, number][] = [
  [4, LID],
  [6, LID],
  ...arc(5, 7.2, 2.75, -65, 62),
  [6.3, 7.4],
  [5, 6.6],
  [3.7, 7.4],
  ...arc(5, 7.2, 2.75, 118, 245),
];

/** A spanner standing on a database, a nut in its jaws. */
export const gcpSpanner = googleCloudProduct({
  name: "Spanner",
  height: 10,
  draw(b, p) {
    drum(b, p);
    b.slab(p.body, SPANNER, 2.9, 4.3, "z");
    b.slab(p.white, inset(SPANNER, 0.42), 2.8, 4.4, "z");
    b.move("throb", [5, 8.6, 3.6], (nut) => nut.slab(p.light, hexagon(5, 8.6, 0.85), 2.9, 4.5, "z"), {
      period: 1.8,
    });
  },
  voxels(v) {
    drumVoxels(v);
    picture(v, [1, 4], 2, ["bb....bb", "bb.ll.bb", "bb.ll.bb", "bbbbbbbb", ".bbbbbb.", "...bb...", "...bb..."], 3);
  },
});
