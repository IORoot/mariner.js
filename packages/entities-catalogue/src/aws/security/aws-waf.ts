import { awsProduct } from "../../cloud.ts";
import { picture } from "../../google-cloud/picture.ts";
import { arc, frame, inset } from "../../shapes.ts";

const SHIELD: [number, number][] = [
  [5, 1],
  [7.4, 2.5],
  [8.9, 4.8],
  [9.4, 8.7],
  [7.2, 8.9],
  [5, 9.9],
  [2.8, 8.9],
  [0.6, 8.7],
  [1.1, 4.8],
  [2.6, 2.5],
];

/** A line of longitude on the globe, `half` as wide as it is across. */
const meridian = (half: number) =>
  arc(5, 6, 1).map(([x, y]): [number, number] => [5 + (x - 5) * half, 6 + (y - 6) * (half + 1.1)]);

/** A shield, the web behind it as a globe. */
export const awsWaf = awsProduct({
  name: "AWS WAF",
  category: "security",
  height: 10,
  draw(b, p) {
    b.slab(p.body, SHIELD, 2.4, 5, "z");
    b.slab(p.white, inset(SHIELD, 0.55), 2.3, 5.1, "z");
    b.cylinder(p.accent, [5, 6, 3.7], 2.7, 3, { axis: "z" });
    b.box(p.white, [2.4, 5.8, 2.1], [7.6, 6.2, 5.3], { bevel: 0 });
    b.slab(p.white, frame(meridian(1.55), meridian(1.1)), 2.1, 5.3, "z");
    b.move("throb", [5, 6, 5.4], (web) => web.ball(p.light, [5, 6, 5.2], 0.8, { glow: true }), { period: 2 });
  },
  voxels(v) {
    // A plain cross: the globe is too fine.
    picture(v, [0, 4], 2, [
      "bbbbbbbbb",
      "bbbblbbbb",
      "bbbblbbbb",
      "bbbblbbbb",
      "blllllllb",
      ".bbblbbb.",
      ".bbblbbb.",
      "..bbbbb..",
      "....b....",
    ]);
  },
});
