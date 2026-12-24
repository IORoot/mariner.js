import { awsProduct } from "../../cloud.ts";
import { inset } from "../../shapes.ts";
import { drum, drumSkin } from "./drum.ts";

/** Its top leans right: the view from the lower left tips it back upright. */
const BOLT: [number, number][] = [
  [3.4, 3.4],
  [8, 7.9],
  [5.6, 7.3],
  [6.6, 9.95],
  [3.7, 9.1],
  [2, 5.5],
  [4.5, 6.1],
];

/** Lightning striking a database. */
export const awsDynamodb = awsProduct({
  name: "Amazon DynamoDB",
  category: "database",
  height: 10,
  draw(b, p) {
    drum(b, p, [5, 3.6], 3.3, [1, 3.9], 2);
    b.move(
      "bob",
      [5, 7, 3.6],
      (bolt) => {
        bolt.slab(p.body, BOLT, 3.2, 4.4, "z");
        bolt.slab(p.white, inset(BOLT, 0.35), 3.1, 4.5, "z");
      },
      { period: 2.2 },
    );
  },
  voxels(v) {
    drumSkin(v, 3);
    const rows = ["..l....", "..ll...", "...ll..", ".lllll.", "..ll...", "...ll.."];
    rows.forEach((row, up) => {
      v.paint("l", [2, 8], 3, up + 4, (x) => row[x - 2] === "l");
    });
  },
});
