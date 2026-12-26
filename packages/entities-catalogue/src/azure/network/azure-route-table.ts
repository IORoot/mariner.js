import { azureProduct } from "../../cloud.ts";
import { picture } from "../../picture.ts";

/** A signpost's plank from `x0` to `x1`, pointed at the `x1` end. */
const plank = (x0: number, x1: number, y: number): [number, number][] => {
  const point = Math.sign(x1 - x0) * 1.5;
  return [
    [x0, y],
    [x1 - point, y],
    [x1, y + 1.4],
    [x1 - point, y + 2.8],
    [x0, y + 2.8],
  ];
};

/** A signpost, its two arms pointing different ways. */
export const azureRouteTable = azureProduct({
  name: "Azure Route Table",
  height: 10,
  draw(b, p) {
    b.cylinder(p.accent, [5, 1.3, 3.5], 1.6, 0.6);
    b.cylinder(p.metal, [5, 5, 3.5], 0.55, 8);
    const arm = (to: typeof b, colour: string, x0: number, x1: number, y: number) => {
      to.slab(colour, plank(x0, x1, y), 3, 4.4, "z");
      const [from, end] = x1 > x0 ? [x0 + 0.9, x1 - 1.7] : [x1 + 1.7, x0 - 0.9];
      to.box(p.white, [from, y + 1.05, 4.3], [end, y + 1.75, 4.55], { bevel: 0 });
    };
    b.move("sweep", [5, 7.3, 3.7], (top) => arm(top, p.body, 3.6, 9.8, 5.9), { period: 6 });
    arm(b, p.accent, 6.4, 0.2, 2.5);
    b.move("throb", [5, 9.3, 3.5], (cap) => cap.ball(p.light, [5, 9.3, 3.5], 0.7, { glow: true }), { period: 2 });
  },
  voxels(v) {
    v.paint("a", [4, 5], 3, [1, 9]);
    picture(v, [3, 4], 2, ["bbbbbb.", "bllllbb", "bbbbbb."], 6);
    picture(v, [0, 4], 2, [".aaaaaa", "aalllla", ".aaaaaa"], 3);
  },
});
