import { azureProduct } from "../../cloud.ts";
import { picture } from "../../google-cloud/picture.ts";
import { arrow, inset, turned } from "../../shapes.ts";

/** Two broad arrows passing each other: one address going out, another coming in. */
export const azureNatGateway = azureProduct({
  name: "Azure NAT Gateway",
  height: 10,
  draw(b, p) {
    const way = arrow(-4.7, 4.7, 4.1, 2, 2.8);
    for (const x of [2.2, 6.6]) b.box(p.metal, [x, 1, 3], [x + 1.2, 7, 3.8], { bevel: 0 });
    b.slab(p.body, turned(way, 3, [5, 7.8]), 2.6, 4.4, "z");
    b.slab(p.white, turned(inset(way, 0.45), 3, [5, 7.8]), 2.5, 4.5, "z");
    b.slab(p.accent, turned(way, 1, [5, 3.4]), 2.6, 4.4, "z");
    b.slab(p.light, turned(inset(way, 0.45), 1, [5, 3.4]), 2.5, 4.5, "z");
    b.move("slide", [1.7, 7.8, 4.5], (packet) => packet.ball(p.accent, [1.7, 7.8, 4.5], 0.6), {
      period: 2,
      by: [5.6, 0, 0],
    });
  },
  voxels(v) {
    v.paint("a", [4, 5], 3, [1, 8]);
    picture(
      v,
      [0, 4],
      2,
      ["......bb..", "bbbbbbbbbb", "......bb..", "..........", "..........", "..ll......", "llllllllll", "..ll......"],
      2,
    );
  },
});
