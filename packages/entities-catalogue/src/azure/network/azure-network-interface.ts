import { azureProduct } from "../../cloud.ts";
import { lamp } from "@mariner/renderer-three-base/brush";

/** A network card: a board on its gold fingers, a cable's plug going into the port. */
export const azureNetworkInterface = azureProduct({
  name: "Azure Network Interface",
  height: 10,
  draw(b, p) {
    for (let x = 2; x < 7; x += 0.9) b.box(p.amber, [x, 1, 2], [x + 0.55, 2.5, 2.6], { bevel: 0 });
    b.box(p.body, [1.2, 2.3, 1.8], [9.2, 8.8, 2.8], { bevel: 0.12 });
    b.box(p.metal, [0.4, 1, 1.6], [1.3, 9.8, 3.2], { bevel: 0.08 });
    b.box(p.accent, [2, 6.4, 2.7], [4.4, 8.1, 3.4], { bevel: 0.1 });
    b.box(p.accent, [5.2, 6.4, 2.7], [6.2, 8.1, 3.2], { bevel: 0.1 });
    // The port, and the dark of its mouth.
    b.box(p.metal, [3.6, 2.9, 2.7], [8.4, 6, 4.4], { bevel: 0.1 });
    b.box(p.dark, [4.3, 3.4, 4.3], [7.7, 5.5, 4.5], { bevel: 0 });
    lamp(b, p.green, [7.3, 7.3, 2.7], [8.1, 8.1, 3.1]);
    lamp(b, p.amber, [7.3, 6.3, 2.7], [8.1, 7.1, 3.1], 2.3);
    b.move(
      "slide",
      [6, 4.4, 6],
      (plug) => {
        plug.box(p.light, [4.7, 3.7, 5.2], [7.3, 5.2, 6.4], { bevel: 0.15 });
        plug.box(p.white, [5.3, 3.9, 6.3], [6.7, 5, 7], { bevel: 0.15 });
      },
      { period: 2.6, by: [0, 0, -0.8] },
    );
  },
  voxels(v) {
    v.paint("b", [1, 8], 2, [2, 8]);
    v.paint("a", 0, 2, [1, 9]).paint("a", [2, 3], 3, [6, 7]);
    v.paint("l", [2, 6], 2, 1, (x) => x % 2 === 0);
    v.paint("a", [4, 7], [3, 4], [3, 5]).paint("l", [5, 6], [5, 6], 4);
    v.paint("l", 8, 3, [6, 7]);
  },
});
