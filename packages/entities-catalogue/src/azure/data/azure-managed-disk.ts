import { azureProduct } from "../../cloud.ts";
import { round } from "../../product.ts";

/** Two thick platters, one above the other on a spindle. */
export const azureManagedDisk = azureProduct({
  name: "Azure Managed Disks",
  height: 8,
  draw(b, p) {
    const [x, z] = [5, 3.9];
    const platter = (part: typeof b, colour: string, inlay: string, y: number) => {
      part.cylinder(colour, [x, y, z], 3.4, 1.7);
      part.cylinder(inlay, [x, y + 0.87, z], 1.5, 0.1);
      part.cylinder(p.dark, [x, y + 0.93, z], 1, 0.1);
    };
    b.cylinder(p.metal, [x, 3.6, z], 0.8, 5.2);
    platter(b, p.light, p.body, 2.5);
    b.move("bob", [x, 6.4, z], (part) => platter(part, p.body, p.white, 6.4), { period: 4 });
  },
  voxels(v) {
    v.paint("a", [4, 5], [3, 4], [1, 7]);
    for (const [key, z] of [
      ["l", 2],
      ["b", 6],
    ] as const) {
      v.paint(key, [1, 8], [0, 6], [z, z + 1], (x, y) => round(x, y, 1, 0, 8, 7));
      v.paint(key === "l" ? "b" : "l", [3, 6], [2, 4], z + 1, (x, y) => round(x, y, 3, 2, 4, 3));
      v.paint("a", [4, 5], 3, z + 1);
    }
  },
});
