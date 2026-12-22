import { googleCloudProduct } from "../../cloud.ts";
import { arc, inset } from "../../shapes.ts";
import { picture } from "../../picture.ts";

const SHOULDERS: [number, number][] = [[8.9, 1], ...arc(5, 2.4, 3.9, 0, 180), [1.1, 1]];

/** A person carrying a key. */
export const gcpIam = googleCloudProduct({
  name: "Identity and Access Management",
  height: 10,
  draw(b, p) {
    b.slab(p.body, SHOULDERS, 2.4, 4.8, "z");
    b.slab(p.white, inset(SHOULDERS, 0.45), 2.3, 4.9, "z");
    b.cylinder(p.body, [5, 7.7, 3.6], 2.2, 2.4, { axis: "z" });
    b.cylinder(p.white, [5, 7.7, 3.6], 1.75, 2.6, { axis: "z" });
    b.move(
      "bob",
      [5, 3.2, 5.4],
      (key) => {
        key.ring(p.light, [3.3, 3.2, 5.4], 0.95, 0.3, { axis: "z" });
        key.box(p.light, [4.2, 2.9, 5.1], [7.9, 3.5, 5.7], { bevel: 0 });
        for (const x of [6.2, 7.3]) key.box(p.light, [x, 2, 5.1], [x + 0.6, 3.2, 5.7], { bevel: 0 });
      },
      { period: 2.8 },
    );
  },
  voxels(v) {
    picture(v, [0, 4], 2, [
      "...bbbb...",
      "..bbbbbb..",
      "..bbbbbb..",
      "...bbbb...",
      "..bbbbbb..",
      ".bbbbbbbb.",
      "bbbbbbbbbb",
      "bbbbbbbbbb",
      "bbbbbbbbbb",
    ]);
    v.paint("l", [1, 3], 5, [2, 4])
      .paint("b", 2, 5, 3)
      .paint("l", [4, 8], 5, 3)
      .paint("l", 8, 5, 2)
      .paint("l", 6, 5, 2);
  },
});
