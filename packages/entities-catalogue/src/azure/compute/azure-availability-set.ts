import { lamp } from "@mariner/renderer-three-base/brush";
import { azureProduct } from "../../cloud.ts";

/** Two racks on bases of their own with a gap between: one can fail and the other carry on. */
export const azureAvailabilitySet = azureProduct({
  name: "Azure Availability Set",
  height: 10,
  draw(b, p) {
    for (const [i, x] of [0.3, 6].entries()) {
      b.box(p.light, [x, 1, 1.4], [x + 3.7, 1.6, 5.4], { bevel: 0.1 });
      b.box(p.body, [x + 0.35, 1.6, 1.8], [x + 3.35, 9.8, 4.8], { bevel: 0.15 });
      for (let slot = 0; slot < 3; slot++) {
        const y = 2.3 + slot * 2.45;
        b.box(p.accent, [x + 0.7, y, 4.7], [x + 3, y + 1.8, 5], { bevel: 0.05 });
        lamp(b, i ? p.amber : p.green, [x + 1, y + 0.6, 4.9], [x + 1.7, y + 1.2, 5.2], 1.4 + slot * 0.4 + i * 0.3);
        b.box(p.white, [x + 2, y + 0.75, 4.9], [x + 2.7, y + 1.05, 5.1], { bevel: 0 });
      }
    }
  },
  voxels(v) {
    for (const x of [0, 6]) {
      v.paint("l", [x, x + 3], [1, 5], 1).paint("b", [x, x + 3], [2, 4], [2, 9]);
      for (const z of [3, 5, 7]) v.paint("a", [x + 1, x + 2], 4, z).paint("l", x + 1, 4, z);
    }
  },
});
