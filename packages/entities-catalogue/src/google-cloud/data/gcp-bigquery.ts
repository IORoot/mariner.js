import { googleCloudProduct } from "../../cloud.ts";
import { arc, frame } from "../../shapes.ts";
import { picture } from "../../picture.ts";

const [X, Y] = [4.3, 6.35];

/** A magnifying glass over a chart of three bars. */
export const gcpBigquery = googleCloudProduct({
  name: "BigQuery",
  height: 10,
  draw(b, p) {
    const handle: [number, number][] = [
      [6, 3.5],
      [8.5, 1],
      [9.7, 1],
      [9.7, 1.8],
      [7.2, 4.9],
    ];
    b.slab(p.body, handle, 3, 4.5, "z");
    b.slab(p.body, frame(arc(X, Y, 3.6), arc(X, Y, 2.7)), 2.8, 4.7, "z");
    b.cylinder(p.white, [X, Y, 3.7], 2.8, 1.6, { axis: "z" });
    b.box(p.body, [X - 1.85, Y - 1.4, 4.4], [X - 1, Y - 0.1, 4.9], { bevel: 0 });
    b.box(p.body, [X - 0.42, Y - 1.4, 4.4], [X + 0.42, Y + 1.7, 4.9], { bevel: 0 });
    b.move("throb", [X + 1.3, Y - 0.4, 4.6], (bar) =>
      bar.box(p.light, [X + 1, Y - 1.4, 4.4], [X + 1.85, Y + 0.7, 4.9], { bevel: 0, glow: true }),
    );
  },
  voxels(v) {
    picture(v, [0, 4], 2, [
      "..bbbbb...",
      ".baaaaab..",
      "baaabaaab.",
      "baaabalab.",
      "bababalab.",
      "bababalab.",
      ".baaaaab..",
      "..bbbbbbb.",
      ".......bbb",
    ]);
  },
});
