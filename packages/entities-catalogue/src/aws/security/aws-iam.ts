import { awsProduct } from "../../cloud.ts";
import { picture } from "../../google-cloud/picture.ts";
import { arc, frame, inset, turned } from "../../shapes.ts";

/** Pointing up, about the middle of its ring. */
const BLADE: [number, number][] = [
  [-0.75, 2],
  [0.75, 2],
  [0.75, 3.9],
  [2.2, 3.9],
  [2.2, 4.9],
  [0.75, 4.9],
  [0.75, 5.7],
  [1.8, 5.7],
  [1.8, 6.7],
  [0.75, 6.7],
  [0.75, 7.5],
  [-0.75, 7.5],
];

const RING = [3.4, 3.9] as const;

/** A key held up, its teeth to the lower side. */
export const awsIam = awsProduct({
  name: "AWS Identity and Access Management",
  category: "security",
  height: 10,
  draw(b, p) {
    const blade = turned(BLADE, -0.5, RING);
    b.slab(p.body, blade, 2.9, 4.7, "z");
    b.slab(p.white, inset(blade, 0.3), 2.8, 4.8, "z");
    b.slab(p.body, frame(arc(...RING, 2.8), arc(...RING, 1.3)), 2.7, 4.9, "z");
    b.slab(p.white, frame(arc(...RING, 2.4), arc(...RING, 1.7)), 2.6, 5, "z");
    b.move("throb", [3.4, 3.9, 3.8], (who) => who.ball(p.light, [3.4, 3.9, 3.8], 0.9, { glow: true }), { period: 2 });
  },
  voxels(v) {
    // Level: at a slant it is all steps.
    picture(v, [0, 4], 2, [".bbbb.....", "bb..bb....", "b.ll.bbbbb", "b.ll.bbbbb", "bb..bb.b.b", ".bbbb..b.b"], 3);
    v.paint("b", [2, 3], [3, 4], [1, 2]);
  },
});
