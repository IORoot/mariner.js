import { azureProduct } from "../../cloud.ts";
import { monitor } from "./monitor.ts";

/** Three of the virtual machine's monitors, fanned out in steps from the front one up. */
export const azureVmScaleSet = azureProduct({
  name: "Azure Virtual Machine Scale Sets",
  height: 10,
  draw(b, p) {
    const machines = [
      { x: 4.7, y: 6.3, z: 0.6 },
      { x: 2.5, y: 4.2, z: 2.8 },
      { x: 0.3, y: 2.1, z: 5 },
    ];
    for (const [i, { x, y, z }] of machines.entries()) {
      b.box(p.metal, [x + 1.9, 1, z + 0.1], [x + 3.1, y + 0.2, z + 0.7], { bevel: 0.05 });
      monitor(b, p, [x, y], [x + 5, y + 3.7], z);
      const [cx, cy, cz] = [x + 2.5, y + 1.85, z + 1.3];
      b.move(
        i === 2 ? "throb" : "bob",
        [cx, cy, cz],
        (cube) => cube.box(p.light, [cx - 0.75, cy - 0.75, cz - 0.7], [cx + 0.75, cy + 0.75, cz + 0.7], { bevel: 0 }),
        { period: 3 + i },
      );
    }
  },
  voxels(v) {
    for (const [i, x] of [4, 2, 0].entries()) {
      const [y, z] = [i * 2 + 1, 6 - i * 2];
      v.paint("a", x + 2, y, [1, z]);
      v.paint("b", [x, x + 5], y, [z, z + 3]).paint("l", [x + 2, x + 3], y, [z + 1, z + 2]);
    }
  },
});
