import type { Brush } from "@mariner/renderer-three-base/brush";
import { googleCloudProduct } from "../../cloud.ts";
import { inset } from "../../shapes.ts";
import { picture } from "../../picture.ts";

/** Two files with their corners turned down, standing in a tray. */
export const gcpFilestore = googleCloudProduct({
  name: "Filestore",
  height: 10,
  draw(b, p) {
    const file = (brush: Brush, x: number, top: number, z: number) => {
      const page: [number, number][] = [
        [x, 1.6],
        [x + 4.6, 1.6],
        [x + 4.6, top - 1.7],
        [x + 2.9, top],
        [x, top],
      ];
      brush.slab(p.body, page, z, z + 0.8, "z");
      brush.slab(p.white, inset(page, 0.4), z - 0.1, z + 0.9, "z");
      brush.slab(
        p.light,
        [
          [x + 2.9, top - 0.05],
          [x + 2.9, top - 1.7],
          [x + 4.55, top - 1.7],
        ],
        z,
        z + 1.05,
        "z",
      );
      for (const down of [2.6, 3.7])
        brush.box(p.body, [x + 0.9, top - down - 0.5, z + 0.8], [x + 3.6, top - down, z + 1], { bevel: 0 });
    };
    b.move("bob", [6.6, 5, 2.4], (behind) => file(behind, 4.4, 9.7, 1.7), { period: 3 });
    file(b, 1, 8.6, 3.2);
    b.box(p.body, [0.6, 1, 1.2], [9.4, 1.6, 5.6], { bevel: 0 });
    b.box(p.body, [0.6, 1, 4.8], [9.4, 4, 5.6], { bevel: 0.1 });
    b.box(p.white, [3.2, 2.1, 5.5], [6.8, 3.1, 5.75], { bevel: 0 });
  },
  voxels(v) {
    v.paint("b", [0, 9], [1, 5], 1);
    picture(v, [5, 1], 1, ["aal..", "aall.", "aaaaa", "abbba", "aaaaa", "abbba", "aaaaa", "aaaaa"], 2);
    picture(v, [1, 3], 1, ["aal..", "aall.", "aaaaa", "abbba", "aaaaa", "aaaaa"], 2);
    picture(v, [0, 5], 1, ["bbbbbbbbbb", "bbbaaaabbb", "bbbbbbbbbb"]);
  },
});
