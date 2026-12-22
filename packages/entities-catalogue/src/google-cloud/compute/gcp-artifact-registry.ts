import type { Brush } from "@mariner/renderer-three-base/brush";
import { googleCloudProduct } from "../../cloud.ts";
import { picture } from "../../picture.ts";

/** Shelves of packages, the newest just arriving on top. */
export const gcpArtifactRegistry = googleCloudProduct({
  name: "Artifact Registry",
  height: 10,
  draw(b, p) {
    b.box(p.white, [1.5, 1, 1.5], [8.5, 7, 1.9], { bevel: 0 });
    for (const x of [1, 8.3]) b.box(p.body, [x, 1, 1.4], [x + 0.7, 7.4, 5], { bevel: 0 });
    for (const y of [1, 3.9, 6.8]) b.box(p.body, [1, y, 1.4], [9, y + 0.6, 5.1], { bevel: 0 });
    /** Taped down the middle. */
    const parcel = (brush: Brush, colour: string, tape: string, x: number, y: number) => {
      brush.box(colour, [x, y, 3], [x + 2.3, y + 1.9, 5.5], { bevel: 0.08 });
      brush.box(tape, [x + 0.85, y - 0.02, 2.9], [x + 1.45, y + 1.98, 5.6], { bevel: 0 });
    };
    parcel(b, p.white, p.body, 2.1, 1.6);
    parcel(b, p.light, p.white, 5.4, 1.6);
    parcel(b, p.light, p.white, 2.1, 4.5);
    parcel(b, p.white, p.body, 5.4, 4.5);
    b.move("bob", [5, 8.8, 4.2], (newest) => parcel(newest, p.light, p.white, 3.85, 7.7), { period: 2.6 });
  },
  voxels(v) {
    v.paint("a", [1, 9], 1, [1, 6]);
    picture(v, [1, 5], 4, [
      "...lll...",
      "...lll...",
      "bbbbbbbbb",
      "b.ll....b",
      "b.ll....b",
      "bbbbbbbbb",
      "b....ll.b",
      "b....ll.b",
      "bbbbbbbbb",
    ]);
  },
});
