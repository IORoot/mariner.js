import { awsProduct } from "../../cloud.ts";
import { picture } from "../../google-cloud/picture.ts";
import { archway, inset } from "../../shapes.ts";

const SHACKLE = archway(5, 6, 6.8, 3.1, 1.8);

/** A padlock with a hidden password on it. */
export const awsSecretsManager = awsProduct({
  name: "AWS Secrets Manager",
  category: "security",
  height: 10,
  draw(b, p) {
    b.slab(p.body, SHACKLE, 2.8, 4.6, "z");
    b.slab(p.white, inset(SHACKLE, 0.35), 2.7, 4.7, "z");
    b.box(p.body, [1, 1, 1.3], [9, 6.4, 6.1], { bevel: 0.2 });
    b.box(p.white, [1.6, 2.1, 1.2], [8.4, 5.3, 6.2], { bevel: 0 });
    b.box(p.accent, [2, 2.5, 1.1], [8, 4.9, 6.3], { bevel: 0 });
    b.move(
      "blink",
      [5, 3.7, 6.4],
      (secret) => {
        for (const x of [3.3, 5, 6.7]) secret.ball(p.light, [x, 3.7, 6.3], 0.6, { glow: true });
      },
      { period: 2.4 },
    );
  },
  voxels(v) {
    v.paint("b", [1, 8], [1, 5], [1, 5]).paint("a", [2, 7], 5, [2, 4]);
    for (const x of [2, 4, 6]) v.paint("l", x, 5, 3);
    picture(v, [2, 4], 2, [".bbbb.", "bb..bb", "b....b", "b....b"], 6);
  },
});
