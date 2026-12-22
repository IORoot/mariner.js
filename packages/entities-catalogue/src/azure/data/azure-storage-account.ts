import { azureProduct } from "../../cloud.ts";

/** A chest of three long drawers under a blue header, like a table of what is stored. */
export const azureStorageAccount = azureProduct({
  name: "Azure Storage Account",
  height: 9,
  draw(b, p) {
    b.box(p.white, [0.6, 1, 1.6], [9.4, 7.4, 5], { bevel: 0.1 });
    b.box(p.body, [0.4, 7.2, 1.4], [9.6, 9, 5.3], { bevel: 0.15 });
    const drawer = (part: typeof b, front: string, handle: string, y: number) => {
      part.box(front, [1.1, y, 4.8], [8.9, y + 1.5, 5.6], { bevel: 0.08 });
      part.box(handle, [3.9, y + 0.5, 5.5], [6.1, y + 1, 6], { bevel: 0 });
    };
    for (const y of [1.3, 5.3]) drawer(b, p.accent, p.white, y);
    b.move("throb", [5, 4.05, 5.2], (part) => drawer(part, p.body, p.white, 3.3), { period: 3 });
  },
  voxels(v) {
    v.paint("l", [0, 9], [2, 4], [1, 6]).paint("b", [0, 9], [1, 5], [7, 8]);
    for (const z of [1, 3, 5]) v.paint(z === 3 ? "a" : "b", [1, 8], 5, z);
  },
});
