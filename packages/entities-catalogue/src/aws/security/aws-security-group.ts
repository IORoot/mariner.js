import { awsProduct } from "../../cloud.ts";

/** An instance in a box of dashes, as it is drawn on every plan. */
export const awsSecurityGroup = awsProduct({
  name: "Security Group",
  category: "security",
  height: 10,
  draw(b, p) {
    const [min, max] = [
      [0.6, 1, 0.7],
      [9.4, 9.9, 6.8],
    ] as const;
    const thick = 0.75;
    for (const along of [0, 1, 2]) {
      const [across, up] = [(along + 1) % 3, (along + 2) % 3];
      const length = max[along]! - min[along]!;
      for (const a of [min[across]!, max[across]! - thick])
        for (const c of [min[up]!, max[up]! - thick])
          for (const [from, to] of [
            [0, 0.24],
            [0.38, 0.62],
            [0.76, 1],
          ] as const) {
            const corner = (at: number, wide: number) => {
              const point: [number, number, number] = [0, 0, 0];
              point[along] = min[along]! + at * length;
              point[across] = a + wide;
              point[up] = c + wide;
              return point;
            };
            b.box(p.body, corner(from, 0), corner(to, thick), { bevel: 0 });
          }
    }
    b.box(p.white, [3.1, 2.6, 2], [6.9, 6.4, 5.4], { bevel: 0.1 });
    b.move("throb", [5, 4.5, 3.7], (instance) => instance.box(p.light, [3.7, 3.2, 1.9], [6.3, 5.8, 5.5]), {
      period: 2.2,
    });
  },
  voxels(v) {
    const edges = (x: number, y: number, z: number) =>
      Number(x === 0 || x === 9) + Number(y === 0 || y === 6) + Number(z === 1 || z === 9) > 1;
    v.paint(
      "b",
      [0, 9],
      [0, 6],
      [1, 9],
      (x, y, z) => edges(x, y, z) && ![2, 7].includes(x) && y % 3 !== 2 && z % 4 !== 3,
    );
    v.paint("l", [3, 6], [2, 5], [2, 5]);
  },
});
