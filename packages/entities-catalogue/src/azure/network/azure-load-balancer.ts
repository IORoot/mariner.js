import { azureProduct } from "../../cloud.ts";
import { picture } from "../../google-cloud/picture.ts";
import { arrow, inset, turned } from "../../shapes.ts";

/** A diamond on its point, one line coming in at the top and leaving as three arrows. */
export const azureLoadBalancer = azureProduct({
  name: "Azure Load Balancer",
  height: 10,
  draw(b, p) {
    b.box(p.accent, [3.4, 1, 2.2], [6.6, 1.8, 5], { bevel: 0.1 });
    // A pale rim, or it is lost on ground of its own colour.
    b.slab(p.light, turned(DIAMOND, 0, [5, 5.6]), 3, 4.2, "z");
    b.slab(p.body, turned(inset(DIAMOND, 0.4), 0, [5, 5.6]), 2.9, 4.3, "z");
    const front = (outline: [number, number][]) => b.slab(p.white, outline, 2.75, 4.45, "z");
    front(turned(arrow(0, 3.7, 2.3, 0.8, 1.5), 1.2, [5, 5.9]));
    front(turned(arrow(0, 3.7, 2.3, 0.8, 1.5), 2, [5, 5.9]));
    front(turned(arrow(0, 3.7, 2.3, 0.8, 1.5), 2.8, [5, 5.9]));
    b.box(p.white, [4.6, 5.9, 2.75], [5.4, 9.2, 4.45], { bevel: 0 });
    b.move("throb", [5, 5.9, 4.5], (spark) => spark.ball(p.light, [5, 5.9, 4.5], 0.85, { glow: true }), { period: 2 });
  },
  voxels(v) {
    picture(v, [0, 4], 2, [
      "....b....",
      "...blb...",
      "..bblbb..",
      ".bbblbbb.",
      "bblllllbb",
      ".blblblb.",
      "..bblbb..",
      "...blb...",
      "....b....",
    ]);
  },
});

/** About its middle. */
const DIAMOND: [number, number][] = [
  [0, -4.3],
  [4.6, 0],
  [0, 4.3],
  [-4.6, 0],
];
