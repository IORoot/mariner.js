import type { Point } from "@mariner/renderer-three-base/brush";
import { googleCloudProduct } from "../../cloud.ts";
import { picture } from "../../picture.ts";

const HUB: Point = [5, 4.6, 3.6];

const SUBSCRIBERS: readonly Point[] = [
  [5, 8.4, 3.6],
  [1.6, 2.5, 3.6],
  [8.4, 2.5, 3.6],
];

/** A topic passing its messages on to three subscribers, all round it. */
export const gcpPubSub = googleCloudProduct({
  name: "Pub/Sub",
  height: 10,
  draw(b, p) {
    for (const at of SUBSCRIBERS) {
      b.beam(p.body, HUB, at, 0.8);
      b.ball(p.body, at, 1.5);
      b.cylinder(p.white, [at[0], at[1], at[2] + 1.2], 0.85, 0.7, { axis: "z" });
    }
    b.cylinder(p.body, HUB, 2, 2, { axis: "z" });
    b.cylinder(p.white, HUB, 1.6, 2.2, { axis: "z" });
    b.move("throb", HUB, (topic) => topic.ball(p.light, [HUB[0], HUB[1], HUB[2] + 0.6], 1.15, { glow: true }), {
      period: 1.4,
    });
  },
  voxels(v) {
    picture(v, [0, 4], 3, [
      "...bbbb...",
      "...baab...",
      "...bbbb...",
      "....bb....",
      "...bbbb...",
      "...bllb...",
      "bbbbllbbbb",
      "bab.bb.bab",
      "bbb....bbb",
    ]);
  },
});
