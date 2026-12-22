import { azureProduct } from "../../cloud.ts";
import { container } from "../../shapes.ts";

/** Seven containers stacked as a honeycomb: two, three, two. */
export const azureAks = azureProduct({
  name: "Azure Kubernetes Service",
  height: 9,
  draw(b, p) {
    const [wide, high] = [2.75, 2.45];
    for (const [row, starts] of [
      [1.95, 5.3],
      [0.4, 3.62, 6.84],
      [1.95, 5.3],
    ].entries())
      for (const x of starts) {
        const y = 1 + row * (high + 0.3);
        container(b, { walls: p.accent, bars: p.light }, [x, y, 1.4], [x + wide, y + high, 6.4], {
          front: 2,
          right: 4,
        });
      }
    b.move("throb", [5, 5, 6.5], (door) => door.box(p.light, [4.1, 4.2, 6.2], [5.8, 5.8, 6.6], { glow: true }), {
      period: 2,
    });
  },
  voxels(v) {
    for (const [row, starts] of [
      [2, 5],
      [1, 4, 7],
      [2, 5],
    ].entries())
      for (const x of starts) {
        const z = 1 + row * 3;
        v.paint("b", [x, x + 1], [1, 6], [z, z + 1]).paint("l", x, 6, [z, z + 1]);
      }
  },
});
