import { azureProduct } from "../../cloud.ts";
import { arrow, inset, turned } from "../../shapes.ts";

/** An upright ring to go in by, and three arrows fanning out of it. */
export const azureAppGateway = azureProduct({
  name: "Azure Application Gateway",
  height: 10,
  draw(b, p) {
    b.box(p.accent, [2, 1, 2.2], [4, 2.8, 5], { bevel: 0.1 });
    b.ring(p.light, [3, 5.7, 3.6], 3.05, 0.45, { axis: "x" });
    for (const [quarters, length] of [
      [2.5, 5.8],
      [3, 6.6],
      [3.5, 5.8],
    ] as const) {
      const way = arrow(0.6, length, 2.9, 1.2, 1.9);
      b.slab(p.body, turned(way, quarters, [3, 5.7]), 2.9, 4.3, "z");
      b.slab(p.white, turned(inset(way, 0.32), quarters, [3, 5.7]), 2.8, 4.4, "z");
    }
    // In front of the arrows: the ring would hide it on its way in.
    b.move("slide", [3.6, 5.7, 5], (request) => request.ball(p.light, [3.6, 5.7, 5], 0.8, { glow: true }), {
      period: 1.6,
      by: [4.8, 0, 0],
    });
  },
  voxels(v) {
    v.paint("a", 2, [2, 4], 1);
    v.paint("l", 2, [0, 6], [2, 8], (_, y, z) => {
      const away = Math.hypot(y - 3, z - 5);
      return away < 3.7 && away > 2.4;
    });
    const rows = [".....bbb", "....b.bb", "...b...b", "bbbbbbbb", "...b...b", "....b.bb", ".....bbb"];
    rows.forEach((row, down) => {
      v.paint("b", [2, 9], 3, 8 - down, (x) => row[x - 2] === "b");
    });
    v.paint("l", 0, 3, 5);
  },
});
