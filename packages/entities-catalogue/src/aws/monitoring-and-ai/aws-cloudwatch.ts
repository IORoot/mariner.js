import { awsProduct } from "../../cloud.ts";
import { picture } from "../../google-cloud/picture.ts";
import { inset, puff } from "../../shapes.ts";

const CLOUD = puff([0.3, 1], 9.4, 8.6);

const PULSE = [
  [1.3, 3.4],
  [3.2, 3.4],
  [4.2, 6.6],
  [5.5, 2.4],
  [6.4, 4.4],
  [8, 4.4],
] as const;

/** A cloud with its pulse taken. */
export const awsCloudwatch = awsProduct({
  name: "Amazon CloudWatch",
  category: "monitoring",
  height: 10,
  draw(b, p) {
    b.slab(p.body, CLOUD, 2.6, 5, "z");
    b.slab(p.white, inset(CLOUD, 0.5), 2.5, 5.1, "z");
    for (const [i, [x, y]] of PULSE.slice(1).entries())
      b.beam(p.accent, [PULSE[i]![0], PULSE[i]![1], 5.1], [x, y, 5.1], 0.5);
    b.move("throb", [8, 4.4, 5.2], (now) => now.ball(p.light, [8, 4.4, 5.2], 0.75, { glow: true }), { period: 1.2 });
  },
  voxels(v) {
    picture(v, [0, 4], 3, [
      "...bbb....",
      "..bbbbbb..",
      ".bbabbbbb.",
      "bbbabbbbbb",
      "bbababbaal",
      "aabbababbb",
      "bbbbbabbbb",
      ".bbbbbbbb.",
    ]);
  },
});
