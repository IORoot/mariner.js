import { lamp } from "@mariner/renderer-three-base/brush";
import { azureProduct } from "../../cloud.ts";

/** Three server blades, one on another: the compute that web apps share. */
export const azureAppServicePlan = azureProduct({
  name: "Azure App Service plan",
  height: 10,
  draw(b, p) {
    for (const x of [1.2, 8]) b.box(p.metal, [x, 1, 2.6], [x + 0.8, 9, 3.8], { bevel: 0 });
    for (const [i, y] of [1.4, 4.2, 7].entries()) {
      b.box(p.body, [0.4, y, 1.4], [9.6, y + 2.2, 5.6], { bevel: 0.2 });
      b.box(p.accent, [0.9, y + 0.4, 5.5], [9.1, y + 1.8, 5.8], { bevel: 0.05 });
      for (let dot = 0; dot < 3; dot++) {
        const x = 1.5 + dot * 1.2;
        lamp(b, p.light, [x, y + 0.75, 5.7], [x + 0.7, y + 1.45, 6], 1.2 + ((i + dot) % 3) * 0.5);
      }
      for (let slot = 0; slot < 3; slot++)
        b.box(p.white, [5.6 + slot, y + 0.7, 5.7], [6.1 + slot, y + 1.5, 5.9], { bevel: 0 });
    }
  },
  voxels(v) {
    for (const z of [1, 4, 7]) {
      v.paint("b", [0, 9], [1, 5], [z, z + 1]).paint("a", [1, 8], 5, z);
      v.paint("l", [1, 5], 5, z, (x) => x % 2 === 1);
    }
    v.paint("a", [1, 8], 3, [3, 6], (x) => x === 1 || x === 8);
  },
});
