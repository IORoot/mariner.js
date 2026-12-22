import { googleCloudProduct } from "../../cloud.ts";
import { picture } from "../../picture.ts";
import { drum, drumVoxels, LID } from "./drum.ts";

/** Two sticks of memory standing on a database: it is kept in RAM. */
export const gcpMemorystore = googleCloudProduct({
  name: "Memorystore",
  height: 9,
  draw(b, p) {
    drum(b, p);
    for (const z of [1.7, 4.7]) {
      // A row of contacts with the notch in it, and the board above.
      b.box(p.light, [0.8, LID, z], [4, LID + 1.2, z + 0.6], { bevel: 0 });
      b.box(p.light, [4.8, LID, z], [9.2, LID + 1.2, z + 0.6], { bevel: 0 });
      b.box(p.body, [0.2, LID + 1, z - 0.1], [9.8, 8.9, z + 0.7], { bevel: 0 });
      for (const x of [0.9, 3.05, 5.2, 7.35]) b.box(p.white, [x, 4.8, z - 0.3], [x + 1.6, 7.6, z + 0.9], { bevel: 0 });
    }
    b.move("blink", [8.8, 8.3, 5.5], (lamp) => lamp.box(p.light, [8.2, 8, 5.3], [9.4, 8.6, 5.6], { glow: true }), {
      period: 1.2,
    });
  },
  voxels(v) {
    drumVoxels(v);
    const stick = ["bbbbbbbbbb", "baabaabaab", "baabaabaab", "bbbbbbbbbb", "llll.lllll"];
    for (const y of [1, 5]) picture(v, [0, y], 1, stick, 3);
  },
});
