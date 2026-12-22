import { awsProduct } from "../../cloud.ts";
import { picture } from "../../google-cloud/picture.ts";
import { arc, inset } from "../../shapes.ts";

const TICK: [number, number][] = [
  [6.9, 2.4],
  [8.7, 4.4],
  [8.1, 5],
  [6.9, 3.7],
  [6.2, 4.3],
  [5.6, 3.6],
];

/** Someone signed in: a person with a tick beside them. */
export const awsCognito = awsProduct({
  name: "Amazon Cognito",
  category: "security",
  height: 10,
  draw(b, p) {
    const shoulders = arc(4.1, 1, 3.6, 0, 180).map(([x, y]): [number, number] => [x, 1 + (y - 1) * 1.15]);
    b.slab(p.body, shoulders, 1.6, 4.4, "z");
    b.slab(p.white, inset(shoulders, 0.6), 1.5, 4.5, "z");
    b.ball(p.body, [4.1, 7.8, 3], 2.1);
    b.move(
      "bob",
      [7.2, 3.6, 5.6],
      (badge) => {
        badge.cylinder(p.accent, [7.2, 3.6, 5.6], 2.4, 1.2, { axis: "z" });
        badge.cylinder(p.white, [7.2, 3.6, 5.6], 2, 1.4, { axis: "z" });
        badge.slab(p.accent, TICK, 6.1, 6.5, "z");
      },
      { period: 2.6 },
    );
  },
  voxels(v) {
    v.paint(
      "b",
      [2, 5],
      [1, 4],
      [6, 9],
      (x, y, z) => [x - 2, 5 - x, y - 1, 4 - y, z - 6, 9 - z].filter((n) => !n).length < 2,
    );
    v.paint("b", [0, 7], [1, 4], [1, 4], (x, _, z) => z < 4 || (x > 0 && x < 7));
    picture(v, [4, 6], 1, ["llllll", "llllal", "lalall", "llalll", "llllll"]);
  },
});
