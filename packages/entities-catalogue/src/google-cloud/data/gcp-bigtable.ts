import { googleCloudProduct } from "../../cloud.ts";
import { picture } from "../../picture.ts";
import { drum, drumVoxels, LID } from "./drum.ts";

const [WIDE, TALL] = [3.05, 2.35];

/** A table of cells on a database, the next one on its way in. */
export const gcpBigtable = googleCloudProduct({
  name: "Bigtable",
  height: 10,
  draw(b, p) {
    drum(b, p);
    for (const [row, cells] of [3, 3, 2].entries()) {
      const y = LID + row * TALL;
      b.box(p.body, [0.4, y, 2.6], [0.4 + cells * WIDE, y + TALL, 4.6], { bevel: 0 });
      for (let x = 0.4; x < 0.4 + cells * WIDE - 0.1; x += WIDE)
        b.box(p.white, [x + 0.35, y + 0.35, 2.5], [x + WIDE - 0.35, y + TALL - 0.35, 4.7], { bevel: 0 });
    }
    b.move("bob", [8.2, 9, 3.6], (cell) => cell.box(p.light, [7, 7.9, 2.6], [9.6, 9.7, 4.6], { bevel: 0.1 }), {
      period: 2.4,
    });
  },
  voxels(v) {
    drumVoxels(v);
    const [line, cells] = ["bbbbbbbbbb", "baabaabaab"];
    picture(v, [0, 4], 2, ["bbbbbbb.ll", "baabaab.ll", "baabaab...", line, cells, cells, line], 3);
  },
});
