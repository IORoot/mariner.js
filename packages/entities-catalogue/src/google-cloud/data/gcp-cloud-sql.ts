import { googleCloudProduct } from "../../cloud.ts";
import { drum, drumVoxels } from "./drum.ts";

/** The plain database: a tall drum of three tiers. */
export const gcpCloudSql = googleCloudProduct({
  name: "Cloud SQL",
  height: 10,
  draw(b, p) {
    drum(b, p, 3, 9.7);
    b.move("throb", [5, 9.75, 3.6], (lamp) => lamp.cylinder(p.light, [5, 9.8, 3.6], 1.3, 0.3, { glow: true }), {
      period: 2,
    });
  },
  voxels(v) {
    drumVoxels(v, 9);
    v.paint("l", [4, 5], [3, 4], 9);
  },
});
