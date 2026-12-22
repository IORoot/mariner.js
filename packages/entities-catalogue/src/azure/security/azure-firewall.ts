import { azureProduct } from "../../cloud.ts";
import { puff } from "../../shapes.ts";

/** A wall of blue bricks in lit mortar with a cloud before it: no battlements, unlike the starter Pack's `firewall`. */
export const azureFirewall = azureProduct({
  name: "Azure Firewall",
  height: 9,
  draw(b, p) {
    const [left, right, brick, course] = [0.9, 9.1, 2.73, 1.58];
    b.box(p.light, [left + 0.12, 1, 1.9], [right - 0.12, 8.6, 3.7], { bevel: 0 });
    for (let row = 0; row < 5; row++) {
      const y = 1.05 + row * course;
      for (let i = 0; i < 4; i++) {
        const from = left + (i - (row % 2) / 2) * brick;
        const [x0, x1] = [Math.max(left, from), from + brick > right - 0.1 ? right : from + brick - 0.24];
        if (x1 - x0 > 0.4) b.box(p.body, [x0, y, 1.6], [x1, y + course - 0.24, 4], { bevel: 0.12 });
      }
    }
    b.move("bob", [6.6, 3, 5.6], (cloud) => cloud.slab(p.white, puff([3.3, 1.4], 6.4, 4.4), 4.8, 6.7, "z"), {
      period: 4,
    });
  },
  voxels(v) {
    v.paint("b", [0, 9], [2, 3], [1, 8]);
    // Courses of bricks three long, staggered.
    v.paint("l", [0, 9], [2, 3], [1, 8], (x, _, z) => z % 3 === 0 || (x + (Math.floor(z / 3) % 2) * 2) % 4 === 3);
    v.paint("l", [4, 9], [5, 6], [1, 2]).paint("l", [5, 8], [5, 6], 3).paint("l", [6, 7], [5, 6], 4);
  },
});
