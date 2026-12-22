import { googleCloudProduct } from "../../cloud.ts";
import { inset } from "../../shapes.ts";
import { picture } from "../../picture.ts";

const [X, Y] = [5, 4.9];

/** A jet engine between two wings, its fan turning. */
export const gcpAppEngine = googleCloudProduct({
  name: "App Engine",
  height: 8,
  draw(b, p) {
    b.box(p.body, [4, 1, 2.6], [6, 2.4, 4.4], { bevel: 0 });
    for (const side of [-1, 1]) {
      const wing: [number, number][] = [
        [X + side * 2, 3.3],
        [X + side * 2, 6.6],
        [X + side * 4.95, 6.4],
        [X + side * 4.95, 4.5],
      ];
      b.slab(p.body, wing, 3.4, 4.5, "z");
      b.slab(p.white, inset(wing, 0.45), 3.3, 4.6, "z");
    }
    b.cylinder(p.body, [X, Y, 3.5], 2.9, 2.6, { axis: "z" });
    b.cylinder(p.white, [X, Y, 3.5], 2.5, 2.8, { axis: "z" });
    b.cylinder(p.dark, [X, Y, 3.5], 2.1, 2.9, { axis: "z" });
    b.move(
      "roll",
      [X, Y, 5],
      (fan) => {
        for (let i = 0; i < 5; i++) {
          const turn = (i * Math.PI * 2) / 5;
          const at = (out: number, across: number): [number, number] => [
            X + Math.sin(turn) * out + Math.cos(turn) * across,
            Y + Math.cos(turn) * out - Math.sin(turn) * across,
          ];
          fan.slab(p.white, [at(0.4, -0.3), at(1.95, -0.65), at(1.95, 0.55), at(0.4, 0.3)], 4.9, 5.1, "z");
        }
        fan.cylinder(p.light, [X, Y, 5.1], 0.7, 0.6, { axis: "z" });
      },
      { period: 2 },
    );
  },
  voxels(v) {
    picture(v, [0, 4], 2, [
      "...bbbb...",
      "..baaaab..",
      "bbaallaabb",
      "bbaallaabb",
      "..baaaab..",
      "...bbbb...",
      "....bb....",
    ]);
  },
});
