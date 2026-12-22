import { googleCloudProduct } from "../../cloud.ts";
import { sparkle } from "../../shapes.ts";

/** A plug on its way into the wall, a spark between them. */
export const gcpInterconnect = googleCloudProduct({
  name: "Cloud Interconnect",
  height: 8,
  draw(b, p) {
    const [y, z] = [4, 3.7];
    b.box(p.body, [0.5, 1, 0.8], [2.9, 7.2, 6.6], { bevel: 0.2 });
    b.box(p.white, [2.7, 1.6, 1.4], [3.05, 6.6, 6], { bevel: 0 });
    for (const side of [-1, 1])
      b.box(p.dark, [2.8, y - 0.5, z + side * 0.9 - 0.45], [3.15, y + 0.5, z + side * 0.9 + 0.45], { bevel: 0 });
    b.box(p.body, [7.2, 1, 2.9], [8.8, 2.8, 4.5], { bevel: 0 });
    b.move(
      "slide",
      [8, y, z],
      (plug) => {
        plug.cylinder(p.body, [9.4, y, z], 0.8, 1, { axis: "x" });
        plug.cylinder(p.body, [8, y, z], 1.9, 1.8, { axis: "x" });
        plug.cylinder(p.white, [7, y, z], 1.6, 0.4, { axis: "x" });
        for (const side of [-1, 1])
          plug.box(p.light, [4.9, y - 0.35, z + side * 0.9 - 0.35], [6.9, y + 0.35, z + side * 0.9 + 0.35], {
            bevel: 0,
          });
      },
      { period: 2.4, by: [-1.2, 0, 0] },
    );
    b.move("throb", [4.9, 6.4, z], (spark) => spark.slab(p.light, sparkle(4.9, 6.4, 1.5), z - 0.4, z + 0.4, "z"), {
      period: 1.2,
    });
  },
  voxels(v) {
    v.paint("b", [0, 2], [1, 6], [1, 6]).paint("a", 2, [2, 5], [2, 5]);
    v.paint("b", [7, 8], [3, 4], 1).paint("b", 9, [3, 4], [3, 4]).paint("b", [7, 8], [2, 5], [2, 5]);
    for (const y of [2, 5]) v.paint("a", [5, 6], y, [3, 4]);
    v.paint("l", 4, [3, 4], [5, 7]).paint("l", [3, 5], [3, 4], 6);
  },
});
