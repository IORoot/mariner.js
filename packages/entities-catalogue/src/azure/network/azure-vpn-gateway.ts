import { azureProduct } from "../../cloud.ts";
import { arc } from "../../shapes.ts";

/** A padlock on a pipe: the tunnel that nobody can look into. */
export const azureVpnGateway = azureProduct({
  name: "Azure VPN Gateway",
  height: 10,
  draw(b, p) {
    b.cylinder(p.body, [5, 3.6, 2.5], 2, 9.2, { axis: "x" });
    for (const x of [0.6, 9.4]) b.cylinder(p.white, [x, 3.6, 2.5], 2.3, 0.8, { axis: "x" });
    b.cylinder(p.dark, [9.75, 3.6, 2.5], 1.5, 0.2, { axis: "x" });
    b.slab(
      p.white,
      [...arc(5, 7.4, 2.2, 0, 180), [2.8, 5], [3.7, 5], ...arc(5, 7.4, 1.3, 180, 0), [6.3, 5], [7.2, 5]],
      4.8,
      5.9,
      "z",
    );
    b.box(p.light, [2.1, 1.2, 4.2], [7.9, 6, 6.5], { bevel: 0.15 });
    b.move(
      "throb",
      [5, 3.6, 6.5],
      (keyhole) => {
        keyhole.cylinder(p.accent, [5, 4.2, 6.5], 0.8, 0.3, { axis: "z" });
        keyhole.box(p.accent, [4.65, 2.2, 6.35], [5.35, 4.2, 6.65], { bevel: 0 });
      },
      { period: 3 },
    );
  },
  voxels(v) {
    v.paint("b", [0, 9], [1, 3], [1, 4]).paint("l", [0, 0], [1, 3], [1, 4]).paint("l", 9, [1, 3], [1, 4]);
    v.paint("b", 3, 4, [6, 8]).paint("b", 6, 4, [6, 8]).paint("b", [3, 6], 4, 9);
    v.paint("l", [2, 7], [4, 5], [1, 5]).paint("a", [4, 5], 5, [2, 4]);
  },
});
