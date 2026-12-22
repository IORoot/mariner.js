import { azureProduct } from "../../cloud.ts";
import { picture } from "../../google-cloud/picture.ts";

const [ACROSS, UP] = [
  [1.1, 5, 8.9],
  [2.2, 5.5, 8.8],
] as const;

/** A grid of points joined by lines, an event lit at its middle. */
export const azureEventGrid = azureProduct({
  name: "Azure Event Grid",
  height: 10,
  draw(b, p) {
    for (const x of ACROSS) b.box(p.light, [x - 0.35, 1, 3.2], [x + 0.35, 8.8, 3.9], { bevel: 0 });
    for (const y of UP) b.box(p.light, [1.1, y - 0.35, 3.2], [8.9, y + 0.35, 3.9], { bevel: 0 });
    for (const [i, x] of ACROSS.entries())
      for (const [j, y] of UP.entries()) {
        if (i === 1 && j === 1) continue;
        b.box((i + j) % 2 ? p.white : p.body, [x - 1.05, y - 1.05, 2.5], [x + 1.05, y + 1.05, 4.6], { bevel: 0.12 });
      }
    b.move("throb", [5, 5.5, 3.8], (event) => event.ball(p.amber, [5, 5.5, 3.8], 1.3, { glow: true }), {
      period: 1.6,
    });
  },
  voxels(v) {
    picture(v, [1, 4], 2, [
      "bb.ll.bb",
      "bbbbbbbb",
      "...bb...",
      "ll.ll.ll",
      "llbllbll",
      "...bb...",
      "bb.bb.bb",
      "bbbllbbb",
    ]);
  },
});
