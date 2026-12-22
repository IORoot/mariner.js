import { azureProduct } from "../../cloud.ts";
import { hoop, sparkle } from "../../shapes.ts";

/** A planet with a tilted ring, two stars beside it. */
export const azureCosmosDb = azureProduct({
  name: "Azure Cosmos DB",
  height: 10,
  draw(b, p) {
    const centre = [5, 5.4, 3.9] as const;
    b.cylinder(p.accent, [5, 1.9, 3.9], 0.8, 1.8);
    b.ball(p.body, centre, 2.7);
    hoop(b, p.light, centre, 3.55, 0.6, [-0.45, 1, 0.1]);
    for (const [x, y, z, period] of [
      [1.6, 8.6, 4, 2.2],
      [8.4, 2.9, 6, 3],
    ] as const)
      b.move("throb", [x, y, z], (part) => part.slab(p.white, sparkle(x, y, 1.4), z - 0.3, z + 0.3, "z"), { period });
  },
  voxels(v) {
    v.paint("a", [4, 5], [3, 4], 1);
    v.paint("b", [2, 7], [1, 6], [2, 8], (x, y, z) => Math.hypot(x - 4.5, y - 3.5, z - 5) < 3.2);
    v.paint("l", [0, 9], [0, 6], [3, 7], (x, y, z) => {
      const away = Math.hypot(x - 4.5, (y - 3) * 1.25);
      return away > 3.4 && away < 5 && z === Math.round(5 + (x - 4.5) * 0.45);
    });
    v.paint("l", 1, 3, 8).paint("l", 8, 5, 2);
  },
});
