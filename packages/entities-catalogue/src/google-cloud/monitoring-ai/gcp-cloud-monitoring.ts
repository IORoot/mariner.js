import { googleCloudProduct } from "../../cloud.ts";
import { arc, inset } from "../../shapes.ts";
import { picture } from "../../picture.ts";

const [X, Y] = [5, 3.6];

const DIAL: [number, number][] = [[X + 4.5, 1], ...arc(X, Y, 4.5, 0, 180), [X - 4.5, 1]];

/** A dial with its needle up, from calm to alarm. */
export const gcpCloudMonitoring = googleCloudProduct({
  name: "Cloud Monitoring",
  height: 9,
  draw(b, p) {
    b.slab(p.body, DIAL, 2.4, 4.8, "z");
    b.slab(p.white, inset(DIAL, 0.5), 2.3, 4.9, "z");
    for (const [from, to, colour] of [
      [180, 125, p.green],
      [117, 63, p.amber],
      [55, 0, p.red],
    ] as const)
      b.slab(colour, [...arc(X, Y, 3.7, from, to), ...arc(X, Y, 2.6, to, from)], 4.8, 5.05, "z");
    b.beam(p.body, [X, Y, 5.3], [X + 1.9, Y + 2.9, 5.3], 0.6);
    b.move("throb", [X, Y, 5.3], (hub) => hub.cylinder(p.light, [X, Y, 5.3], 1, 0.8, { axis: "z", glow: true }), {
      period: 1.4,
    });
  },
  voxels(v) {
    picture(v, [0, 4], 3, [
      "...bbbb...",
      ".bbaaaabb.",
      ".baaaabab.",
      "baaaabaaab",
      "baaabaaaab",
      "baaallaaab",
      "baaallaaab",
      "bbbbbbbbbb",
    ]);
  },
});
