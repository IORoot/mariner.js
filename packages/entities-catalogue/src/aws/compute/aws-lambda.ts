import { awsProduct } from "../../cloud.ts";

/** Points `[x, y]` round a lambda, its strokes `thin` narrower all round than the full letter. */
const lambda = (thin: number): [number, number][] => {
  const n = thin;
  return [
    [1.7 + n, 9.9 - n],
    [4.5 - n * 0.6, 9.9 - n],
    [7.9 - n * 0.6, 3 - n],
    [9.2 - n, 3 - n],
    [9.2 - n, 1 + n],
    [6.7 + n * 0.6, 1 + n],
    [4.75, 5.2 + n * 1.3],
    [2.9 - n * 0.6, 1 + n],
    [0.8 + n * 1.5, 1 + n],
    [3.75 + n * 0.3, 7.35],
    [3.4 + n * 0.3, 8 + n * 0.6],
    [1.7 + n, 8 + n * 0.6],
  ];
};

/** A standing Greek lambda, a spark of work between its legs. */
export const awsLambda = awsProduct({
  name: "AWS Lambda",
  category: "compute",
  height: 10,
  draw(b, p) {
    b.slab(p.body, lambda(0), 2.6, 5.2, "z");
    b.slab(p.white, lambda(0.5), 2.5, 5.3, "z");
    b.move("throb", [4.75, 2.1, 6], (spark) => spark.ball(p.light, [4.75, 2.1, 6], 0.8, { glow: true }), {
      period: 1.4,
    });
  },
  voxels(v) {
    const rows = [
      "bb.....bb.",
      "bb....bbb.",
      ".bb..bbb..",
      ".bbb.bb...",
      "..bbbbb...",
      "...bbb....",
      "...bb.....",
      "..bbb.....",
      "..bb......",
    ];
    rows.forEach((row, up) => {
      v.paint("b", [0, 9], [3, 4], up + 1, (x) => row[x] === "b");
    });
  },
});
