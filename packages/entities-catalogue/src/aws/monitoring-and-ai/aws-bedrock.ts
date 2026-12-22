import { awsProduct } from "../../cloud.ts";
import { picture } from "../../google-cloud/picture.ts";
import { inset, sparkle } from "../../shapes.ts";

/** The edge of the rock from above. */
const ROCK: [number, number][] = [
  [0.4, 2.2],
  [2.4, 0.5],
  [6.4, 0.7],
  [9.5, 1.8],
  [9.6, 4.6],
  [8, 6.8],
  [4.4, 6.4],
  [1.6, 6.9],
];

const SPARK = sparkle(5, 6.9, 2.8);

/** Layers of rock with a spark of intelligence over them. */
export const awsBedrock = awsProduct({
  name: "Amazon Bedrock",
  category: "ai",
  height: 10,
  draw(b, p) {
    b.slab(p.body, ROCK, 1, 2.2, "y");
    b.slab(p.white, inset(ROCK, 0.35), 2.2, 2.6, "y");
    b.slab(p.body, inset(ROCK, 0.2), 2.6, 3.7, "y");
    b.move(
      "throb",
      [5, 6.9, 3.8],
      (spark) => {
        spark.slab(p.light, SPARK, 3.3, 4.3, "z");
      },
      { period: 2.4 },
    );
  },
  voxels(v) {
    v.paint("b", [0, 9], [0, 6], [1, 3], (x, y) => x + y > 1 && x + y < 14 && x - y < 9 && y - x < 5);
    v.paint("a", [0, 9], [0, 6], 2, (x, y) => x + y > 1 && x + y < 14 && x - y < 9 && y - x < 5);
    picture(v, [2, 4], 2, ["..l..", ".lll.", "lllll", ".lll.", "..l.."], 4);
  },
});
