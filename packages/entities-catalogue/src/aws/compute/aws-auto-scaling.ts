import { awsProduct } from "../../cloud.ts";
import { arrow, inset, turned } from "../../shapes.ts";

/** Four arrows in one, a shaft's width apart at the middle. */
const ARROWS = [0, 1, 2, 3].flatMap((quarters) => turned(arrow(0.85, 4.45, 4.2, 1.7, 2).slice(1), quarters, [5, 5.5]));

/** One instance growing all four ways. */
export const awsAutoScaling = awsProduct({
  name: "Amazon EC2 Auto Scaling",
  category: "compute",
  height: 10,
  draw(b, p) {
    b.slab(p.body, ARROWS, 3.2, 4.8, "z");
    b.slab(p.white, inset(ARROWS, 0.36), 3.1, 4.9, "z");
    b.box(p.accent, [3.7, 4.2, 2.9], [6.3, 6.8, 5.1], { bevel: 0 });
    b.move("throb", [5, 5.5, 5.2], (core) => core.box(p.light, [4.3, 4.8, 5], [5.7, 6.2, 5.4], { glow: true }), {
      period: 2,
    });
  },
  voxels(v) {
    // Free-standing they would be all steps, so they are inked on a block.
    v.paint("b", [0, 8], [3, 4], [1, 9], (x, _, z) => Math.abs(x - 4) + Math.abs(z - 5) < 8);
    v.paint("a", [1, 7], [3, 4], [2, 8], (x, _, z) => {
      const [aside, along] = [Math.abs(x - 4), Math.abs(z - 5)].sort() as [number, number];
      return aside === 0 || (aside === 1 && along === 2);
    });
    v.paint("l", 4, 5, 5);
  },
});
