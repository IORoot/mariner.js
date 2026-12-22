import { azureProduct } from "../../cloud.ts";
import { drum, drumVoxels } from "./drum.ts";

/** Three small drums together: many quick copies, not one store. */
export const azureRedis = azureProduct({
  name: "Azure Cache for Redis",
  height: 8,
  draw(b, p) {
    drum(b, p, [2.3, 2.6], 1.9, 8);
    drum(b, p, [7.7, 2.6], 1.9, 8);
    drum(b, p, [5, 5.1], 1.9, 5.4);
  },
  voxels(v) {
    drumVoxels(v, 0, 0, 4, 7);
    drumVoxels(v, 6, 0, 4, 7);
    drumVoxels(v, 3, 3, 4, 4);
  },
});
