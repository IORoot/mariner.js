import { googleCloudProduct } from "../../cloud.ts";
import { hexagon, inset } from "../../shapes.ts";
import { picture } from "../../picture.ts";

const SHIELD: [number, number][] = [
  [5, 1],
  [7.7, 2.9],
  [9, 5.4],
  [9, 8.8],
  [5, 9.95],
  [1, 8.8],
  [1, 5.4],
  [2.3, 2.9],
];

/** A shield in two halves, lit at its boss. */
export const gcpCloudArmor = googleCloudProduct({
  name: "Google Cloud Armor",
  height: 10,
  draw(b, p) {
    b.box(p.body, [3.4, 1, 2.6], [6.6, 1.8, 4.8], { bevel: 0 });
    b.slab(p.body, SHIELD, 2.7, 4.7, "z");
    const face = inset(SHIELD, 0.6);
    b.slab(p.white, face, 2.55, 4.85, "z");
    const half = inset([face[0]!, face[1]!, face[2]!, face[3]!, face[4]!], 0.4);
    b.slab(p.body, half, 2.45, 4.95, "z");
    b.move("throb", [5, 5.8, 5], (boss) => boss.slab(p.light, hexagon(5, 5.8, 1.5), 4.7, 5.4, "z"), { period: 2.2 });
  },
  voxels(v) {
    picture(v, [1, 4], 2, [
      "bbbbbbbbb",
      "bbbbbbbbb",
      "baaalbbbb",
      "baaalbbbb",
      "baaalbbbb",
      "bbaalbbbb",
      ".baalbbb.",
      "..balbb..",
      "...bbb...",
    ]);
  },
});
