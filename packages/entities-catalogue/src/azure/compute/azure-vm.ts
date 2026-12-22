import { azureProduct } from "../../cloud.ts";
import { monitor } from "./monitor.ts";

/** One wide monitor on its foot, a cube of ice afloat before the screen. */
export const azureVm = azureProduct({
  name: "Azure Virtual Machine",
  height: 9,
  draw(b, p) {
    b.box(p.metal, [2.7, 1, 1.9], [7.3, 1.5, 4.9], { bevel: 0.1 });
    b.box(p.metal, [4.1, 1.4, 2.7], [5.9, 3.6, 3.5], { bevel: 0.1 });
    monitor(b, p, [0.4, 3.2], [9.6, 9], 2.6);
    b.move("bob", [5, 6, 5.1], (cube) => cube.box(p.light, [3.8, 4.8, 3.9], [6.2, 7.2, 6.3], { bevel: 0.08 }), {
      period: 4,
    });
  },
  voxels(v) {
    v.paint("l", [3, 6], [2, 5], 1).paint("l", [4, 5], [3, 4], 2);
    v.paint("b", [0, 9], [3, 4], [3, 8]);
    v.paint("l", [4, 6], [5, 6], [5, 7]);
  },
});
