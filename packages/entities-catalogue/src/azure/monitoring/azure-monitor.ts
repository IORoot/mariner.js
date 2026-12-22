import { azureProduct } from "../../cloud.ts";
import { picture } from "../../google-cloud/picture.ts";
import { arc, frame } from "../../shapes.ts";

const [X, Y] = [5, 3.9];

/** A half-round gauge, its needle well up. */
export const azureMonitor = azureProduct({
  name: "Azure Monitor",
  height: 9,
  draw(b, p) {
    b.box(p.accent, [1.6, 1, 2], [8.4, 2.2, 5], { bevel: 0.1 });
    b.box(p.body, [0.2, 2.2, 2.2], [9.8, Y + 0.05, 4.6], { bevel: 0 });
    b.slab(p.body, arc(X, Y, 4.8, 0, 180), 2.2, 4.6, "z");
    b.slab(p.white, arc(X, Y - 0.6, 4.6, 4, 176), 2.1, 4.7, "z");
    for (const [colour, from] of [
      [p.green, 125],
      [p.amber, 67],
      [p.red, 9],
    ] as const)
      b.slab(
        colour,
        frame(arc(X, Y - 0.3, 4.1, from, from + 46), arc(X, Y - 0.3, 2.3, from, from + 46)),
        4.6,
        4.8,
        "z",
      );
    b.beam(p.accent, [X, Y - 0.3, 4.9], [X + 1.7, Y + 3.2, 5], 0.7);
    b.move("throb", [X, Y - 0.3, 4.9], (hub) => hub.ball(p.light, [X, Y - 0.3, 4.9], 0.8, { glow: true }), {
      period: 1.8,
    });
  },
  voxels(v) {
    picture(v, [0, 4], 3, [
      "...bbbb...",
      ".bbllllbb.",
      ".bllllalb.",
      "bllllalllb",
      "blllaalllb",
      "blllaalllb",
      "bbbbbbbbbb",
      "..aaaaaa..",
    ]);
  },
});
