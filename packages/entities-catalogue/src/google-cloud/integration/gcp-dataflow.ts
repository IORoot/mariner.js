import { googleCloudProduct } from "../../cloud.ts";
import { picture } from "../../picture.ts";

const X = 3.2;
const Z = 3.8;

/** A pipeline: data dropping into a hopper, down the pipe and out at the side. */
export const gcpDataflow = googleCloudProduct({
  name: "Dataflow",
  height: 10,
  draw(b, p) {
    b.cylinder(p.body, [X, 7.2, Z], 2.8, 1.6);
    b.cylinder(p.white, [X, 7.7, Z], 2.3, 0.8);
    b.cylinder(p.body, [X, 5.8, Z], 1.9, 1.4);
    b.cylinder(p.body, [X, 4, Z], 1.15, 2.6);
    b.ball(p.body, [X, 2.7, Z], 1.25);
    b.cylinder(p.body, [5.9, 2.7, Z], 1.15, 5.4, { axis: "x" });
    b.cylinder(p.white, [5.7, 2.7, Z], 1.45, 0.9, { axis: "x" });
    b.cylinder(p.body, [8.9, 2.7, Z], 1.7, 1, { axis: "x" });
    b.cylinder(p.white, [9, 2.7, Z], 1.15, 1.1, { axis: "x" });
    b.move("slide", [X, 8.9, Z], (datum) => datum.ball(p.light, [X, 8.9, Z], 1.1, { glow: true }), {
      period: 1.6,
      by: [0, -1.1, 0],
    });
  },
  voxels(v) {
    picture(v, [0, 5], 4, ["bbbbbb....", "bbbbbb....", ".bbbb....."], 6);
    picture(v, [2, 4], 2, ["bb......", "bb.....b", "bbbabbba", "bbbabbba"], 2);
    v.paint("a", [1, 4], [3, 4], 8);
    v.paint("l", [2, 3], [3, 4], 9);
  },
});
