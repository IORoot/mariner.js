import { googleCloudProduct } from "../../cloud.ts";
import { frame, inset } from "../../shapes.ts";
import { picture } from "../../picture.ts";

type Outline = [number, number][];

/** Of each letter, its outline and the hole in it. */
const A: [Outline, Outline] = [
  [
    [0.4, 1.9],
    [1.6, 1.9],
    [1.6, 3.9],
    [2.6, 3.9],
    [2.6, 1.9],
    [3.8, 1.9],
    [3.8, 6.9],
    [2.8, 7.9],
    [1.4, 7.9],
    [0.4, 6.9],
  ],
  [
    [1.6, 5.1],
    [2.6, 5.1],
    [2.6, 6.7],
    [1.6, 6.7],
  ],
];
const P: [Outline, Outline] = [
  [
    [4.3, 1.9],
    [5.5, 1.9],
    [5.5, 3.9],
    [6.8, 3.9],
    [7.6, 4.7],
    [7.6, 7.1],
    [6.8, 7.9],
    [4.3, 7.9],
  ],
  [
    [5.5, 5.1],
    [6.4, 5.1],
    [6.4, 6.7],
    [5.5, 6.7],
  ],
];

/** The letters API, standing: it is where they are managed. */
export const gcpApigee = googleCloudProduct({
  name: "Apigee",
  height: 8,
  draw(b, p) {
    b.box(p.body, [0.2, 1, 2], [9.8, 2, 5.4], { bevel: 0.1 });
    for (const [outline, hole] of [A, P]) {
      b.slab(p.body, frame(outline, hole), 2.9, 4.5, "z");
      b.slab(p.white, frame(inset(outline, 0.3), inset(hole, -0.3)), 2.8, 4.6, "z");
    }
    b.box(p.body, [8.2, 1.9, 2.9], [9.6, 7.9, 4.5], { bevel: 0 });
    b.move(
      "blink",
      [8.9, 4.9, 4.6],
      (lit) => lit.box(p.light, [8.5, 2.3, 2.7], [9.3, 7.6, 4.7], { glow: true, bevel: 0 }),
      {
        period: 2.4,
      },
    );
  },
  voxels(v) {
    v.paint("b", [0, 9], [2, 5], 1);
    picture(v, [0, 4], 2, ["bbb.bbb.ll", "b.b.b.b.ll", "bbb.bbb.ll", "b.b.b...ll", "b.b.b...ll", "b.b.b...ll"], 2);
  },
});
