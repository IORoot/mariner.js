import { azureProduct } from "../../cloud.ts";
import { container } from "../../shapes.ts";

/** One container through an upright ring, with two apps on its orbit. */
export const azureContainerApps = azureProduct({
  name: "Azure Container Apps",
  height: 10,
  draw(b, p) {
    const [x, y, z, radius] = [5, 5.4, 3.7, 3.9];
    b.ring(p.light, [x, y, z], radius, 0.5, { axis: "z" });
    container(b, { walls: p.accent, bars: p.body }, [2.9, 3.4, 0.8], [7.1, 7.4, 6.9], { front: 2, right: 5 });
    for (const [side, period] of [
      [1, 2],
      [-1, 2.6],
    ] as const) {
      const at = [x + side * radius * 0.7, y + side * radius * 0.71, z] as const;
      b.move("throb", at, (app) => app.ball(p.white, at, 1.05, { glow: true }), { period });
    }
  },
  voxels(v) {
    v.paint("l", [0, 9], 3, [1, 9], (x, _, z) => {
      const away = Math.hypot((x - 4.5) / 5, (z - 5) / 4.5);
      return away < 1.03 && away > 0.77;
    });
    v.paint("b", [3, 6], [0, 6], [3, 7]).paint("l", [4, 4], 6, [4, 6]).paint("l", 6, 6, [4, 6]);
    v.paint("b", [7, 8], [3, 4], [7, 8]).paint("b", [1, 2], [3, 4], [2, 3]);
  },
});
