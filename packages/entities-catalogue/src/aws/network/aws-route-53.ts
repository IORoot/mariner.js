import { awsProduct } from "../../cloud.ts";
import { picture } from "../../google-cloud/picture.ts";
import { inset } from "../../shapes.ts";

/** The shield of a numbered American road. */
const SIGN: [number, number][] = [
  [5, 2.4],
  [7.4, 3],
  [9.1, 4.8],
  [8.8, 7.4],
  [9.3, 8.9],
  [7.9, 9.9],
  [6.4, 9.5],
  [5, 9.9],
  [3.6, 9.5],
  [2.1, 9.9],
  [0.7, 8.9],
  [1.2, 7.4],
  [0.9, 4.8],
  [2.6, 3],
];

/** A road sign for route 53, traffic passing beneath. */
export const awsRoute53 = awsProduct({
  name: "Amazon Route 53",
  category: "network",
  height: 10,
  draw(b, p) {
    b.box(p.body, [4.3, 1, 3.2], [5.7, 4, 4.4], { bevel: 0 });
    b.slab(p.body, SIGN, 2.8, 4.8, "z");
    b.slab(p.white, inset(SIGN, 0.5), 2.7, 4.9, "z");
    for (const [left, uprights] of [
      [2.3, [0, 1]],
      [5.3, [1, 1]],
    ] as const) {
      for (const y of [4.3, 6.05, 7.8]) b.box(p.accent, [left, y, 4.6], [left + 2.4, y + 0.7, 5.1], { bevel: 0 });
      for (const [i, side] of uprights.entries()) {
        const [x, y] = [left + side * 1.7, i ? 4.3 : 6.05];
        b.box(p.accent, [x, y, 4.6], [x + 0.7, y + 2.4, 5.1], { bevel: 0 });
      }
    }
    b.move("slide", [1.4, 1.8, 5.9], (query) => query.ball(p.light, [1.4, 1.8, 5.9], 0.8, { glow: true }), {
      period: 2.4,
      by: [7, 0, 0],
    });
  },
  voxels(v) {
    picture(v, [0, 4], 2, [
      "bbbbbbbbb",
      "blllblllb",
      "blbbbbblb",
      "blllblllb",
      "bbblbbblb",
      "blllblllb",
      ".bbbbbbb.",
      "...bbb...",
      "....b....",
    ]);
    v.paint("l", 7, 4, 1);
  },
});
