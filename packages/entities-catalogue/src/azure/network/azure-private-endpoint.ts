import { azureProduct } from "../../cloud.ts";
import { rounded } from "../../product.ts";
import { frame } from "../../shapes.ts";

/** A link of chain, `thick`, in whichever two directions its axis leaves. */
const link = ([u0, v0]: readonly [number, number], [u1, v1]: readonly [number, number], thick: number) =>
  frame(
    rounded([u0, v0], [u1, v1], 1.9, 4),
    rounded([u0 + thick, v0 + thick], [u1 - thick, v1 - thick], 1.9 - thick * 0.75, 4),
  );

/** Two links of a chain, one through the other, the private address glowing in the second. */
export const azurePrivateEndpoint = azureProduct({
  name: "Azure Private Endpoint",
  height: 9,
  draw(b, p) {
    b.box(p.accent, [2.3, 1, 2.6], [4.1, 3.4, 4.4], { bevel: 0.1 });
    b.slab(p.white, link([0.3, 3.1], [6.1, 8.9], 1.2), 2.9, 4.1, "z");
    b.slab(p.body, link([3.8, 0.7], [9.7, 6.3], 1.2), 5.4, 6.6, "y");
    b.cylinder(p.accent, [7.4, 3.2, 3.5], 0.6, 4.4);
    b.move("throb", [7.4, 6, 3.5], (address) => address.ball(p.light, [7.4, 6, 3.5], 1.15, { glow: true }), {
      period: 2,
    });
  },
  voxels(v) {
    const edge = (u: number, v0: number, w: number, h: number) => u === 0 || v0 === 0 || u === w || v0 === h;
    v.paint("a", [2, 3], 3, [1, 2]);
    v.paint("b", [4, 9], [1, 5], 5, (x, y) => edge(x - 4, y - 1, 5, 4));
    v.paint(
      "l",
      [0, 5],
      3,
      [3, 8],
      (x, _, z) => edge(x, z - 3, 5, 5) && !((x === 0 || x === 5) && (z === 3 || z === 8)),
    );
    v.paint("b", 4, 3, 5);
  },
});
