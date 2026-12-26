import { azureProduct } from "../../cloud.ts";
import { arc, hoop } from "../../shapes.ts";

/** A globe with a mast on top, broadcasting: the address the internet can reach. */
export const azurePublicIp = azureProduct({
  name: "Azure Public IP address",
  height: 10,
  draw(b, p) {
    const globe = [5, 3.9, 3.5] as const;
    b.ball(p.body, globe, 2.8);
    hoop(b, p.white, globe, 2.8, 0.35, [0, 1, 0]);
    hoop(b, p.white, globe, 2.8, 0.35, [1, 0, -0.3]);
    b.cylinder(p.metal, [5, 7.3, 3.5], 0.35, 1.8);
    b.move("throb", [5, 8.7, 3.5], (tip) => tip.ball(p.light, [5, 8.7, 3.5], 0.85, { glow: true }), { period: 1.8 });
    // The waves it sends, a pair to each side.
    for (const [radius, period] of [
      [2, 1.8],
      [3.3, 2.4],
    ] as const)
      b.move(
        "blink",
        [5, 8.7, 3.5],
        (waves) => {
          for (const from of [-22, 158])
            waves.slab(
              p.light,
              [...arc(5, 8.7, radius, from, from + 44), ...arc(5, 8.7, radius - 0.5, from, from + 44).reverse()],
              3.2,
              3.8,
              "z",
            );
        },
        { period },
      );
  },
  voxels(v) {
    v.paint("b", [2, 7], [1, 6], [1, 6], (x, y, z) => Math.hypot(x - 4.5, y - 3.5, z - 3.5) < 3.2);
    v.paint("l", [2, 7], [1, 6], 3, (x, y) => Math.hypot(x - 4.5, y - 3.5) < 3.2);
    v.paint("a", [4, 5], 3, 7).paint("l", [4, 5], 3, [8, 9]);
    v.paint("l", [1, 8], 3, [8, 9], (x) => x === 1 || x === 8);
  },
});
