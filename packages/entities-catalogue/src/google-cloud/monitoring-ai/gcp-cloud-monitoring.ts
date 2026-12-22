import { googleCloudProduct } from "../../cloud.ts";
import { picture } from "../../picture.ts";

/** The readings so far, left to right. */
const READINGS: [number, number][] = [
  [1.8, 5.4],
  [2.9, 5.4],
  [4, 8.2],
  [5.3, 4.8],
  [6.4, 7],
  [7.8, 7],
];

/** A screen on a stand plotting readings, the latest one lit. */
export const gcpCloudMonitoring = googleCloudProduct({
  name: "Cloud Monitoring",
  height: 10,
  draw(b, p) {
    b.box(p.accent, [2.6, 1, 2.2], [7.4, 1.6, 5], { bevel: 0.1 });
    b.box(p.accent, [4.2, 1.6, 3], [5.8, 3.4, 4.2], { bevel: 0 });
    b.box(p.body, [0.6, 3.3, 2.8], [9.4, 9.9, 4.4], { bevel: 0.2 });
    b.box(p.white, [1.2, 3.9, 2.7], [8.8, 9.3, 4.5], { bevel: 0 });
    for (const [i, [x, y]] of READINGS.slice(1).entries()) b.beam(p.body, [...READINGS[i]!, 4.6], [x, y, 4.6], 0.55);
    b.move("throb", [7.8, 7, 4.8], (latest) => latest.ball(p.light, [7.8, 7, 4.8], 0.65, { glow: true }), {
      period: 1.4,
    });
  },
  voxels(v) {
    picture(v, [0, 4], 2, [
      "bbbbbbbbbb",
      "baabaaaaab",
      "baabaaaaab",
      "baababbllb",
      "bbbabbaaab",
      "baaabaaaab",
      "bbbbbbbbbb",
      "....bb....",
      "...bbbb...",
    ]);
  },
});
