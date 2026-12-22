import { awsProduct } from "../../cloud.ts";
import { picture } from "../../google-cloud/picture.ts";
import { arc, inset } from "../../shapes.ts";

/** Flat towards the socket, round behind. */
const PLUG: [number, number][] = [[5.9, 7.9], [5.9, 3.1], ...arc(6.4, 5.5, 2.4, -90, 90)];

/** A plug going into its socket: a line of your own. */
export const awsDirectConnect = awsProduct({
  name: "AWS Direct Connect",
  category: "network",
  height: 10,
  draw(b, p) {
    b.box(p.body, [0.5, 1, 2.2], [2.5, 9.9, 5.2], { bevel: 0.15 });
    b.box(p.white, [0.95, 1.7, 2.1], [2.05, 9.2, 5.3], { bevel: 0 });
    b.box(p.body, [8.7, 1, 3.3], [9.7, 6, 4.3], { bevel: 0 });
    b.move(
      "slide",
      [6, 5.5, 3.8],
      (plug) => {
        for (const y of [3.9, 6.3]) plug.box(p.light, [3.2, y - 0.1, 3.2], [6, y + 1, 4.3], { bevel: 0 });
        plug.slab(p.body, PLUG, 3, 4.6, "z");
        plug.slab(p.white, inset(PLUG, 0.5), 2.9, 4.7, "z");
      },
      { period: 2.4, by: [-0.7, 0, 0] },
    );
  },
  voxels(v) {
    picture(v, [0, 4], 2, [
      "bbb.......",
      "bbb..bbb..",
      "bbbllbbbb.",
      "bbb..bbbbb",
      "bbb..bbb.b",
      "bbbllbbb.b",
      "bbb..bbb.b",
      "bbb......b",
      "bbb......b",
    ]);
  },
});
