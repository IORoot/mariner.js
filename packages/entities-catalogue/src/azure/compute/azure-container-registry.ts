import { azureProduct } from "../../cloud.ts";
import { container, puff } from "../../shapes.ts";

/** A big blue cloud with two stacked containers kept before it. */
export const azureContainerRegistry = azureProduct({
  name: "Azure Container Registry",
  height: 9,
  draw(b, p) {
    b.move("bob", [5, 4.8, 2.4], (cloud) => cloud.slab(p.body, puff([0.2, 1.8], 9.4, 6.9), 1.3, 3.3, "z"), {
      period: 5,
    });
    for (const y of [1, 3.35])
      container(b, { walls: p.dark, bars: p.white }, [4.2, y, 3.9], [9.6, y + 2.2, 7], { front: 5, right: 2 });
  },
  voxels(v) {
    const rows = [".bbbbbbbb.", "bbbbbbbbbb", "bbbbbbbbbb", "bbbbbbbbbb", ".bbbbbbbb.", "..bbbbb...", "...bbb...."];
    rows.forEach((row, up) => {
      v.paint("b", [0, 9], [1, 2], up + 2, (x) => row[x] === "b");
    });
    v.paint("b", [2, 7], [1, 2], 1);
    for (const z of [1, 3]) {
      v.paint("l", [4, 9], [4, 6], [z, z + 1]);
      v.paint("a", [4, 9], [4, 6], z, (x, y) => (y === 6 && x % 2 === 1) || (x === 9 && y === 5));
    }
  },
});
