import { azureProduct } from "../../cloud.ts";
import { picture } from "../../google-cloud/picture.ts";
import { rounded } from "../../product.ts";
import { arrow, inset, turned } from "../../shapes.ts";

/** Streams of events, side by side, across one square hub. */
export const azureEventHubs = azureProduct({
  name: "Azure Event Hubs",
  height: 10,
  draw(b, p) {
    b.slab(p.body, rounded([1.9, 1], [8.1, 9.95], 0.7, 3), 1.6, 3, "z");
    b.slab(p.accent, rounded([2.4, 1.5], [7.6, 9.45], 0.4, 3), 2.9, 3.1, "z");
    for (const [i, y] of [2.75, 5.475, 8.2].entries()) {
      const stream = arrow(0, 9.8, 2.3, 1.1, 1.7);
      b.slab(p.body, turned(stream, 3, [0.1, y]), 3.1, 4.4, "z");
      b.slab(p.white, turned(inset(stream, 0.22), 3, [0.1, y]), 3, 4.5, "z");
      b.move("slide", [1.2, y, 4.4], (event) => event.ball(p.amber, [1.2, y, 4.4], 0.75, { glow: true }), {
        period: 1.4 + i * 0.3,
        by: [6.4, 0, 0],
      });
    }
  },
  voxels(v) {
    picture(v, [0, 4], 3, [
      "..bbbbbb..",
      "llllllllll",
      "..bbbbbb..",
      "..bbbbbb..",
      "llllllllll",
      "..bbbbbb..",
      "..bbbbbb..",
      "llllllllll",
      "..bbbbbb..",
    ]);
  },
});
