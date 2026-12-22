import { azureProduct } from "../../cloud.ts";
import { picture } from "../../google-cloud/picture.ts";
import { arc } from "../../shapes.ts";

/** A person before a tall gem, one side of it in shade, with a lit tip. */
export const azureEntraId = azureProduct({
  name: "Microsoft Entra ID",
  height: 10,
  draw(b, p) {
    const facet = (colour: string, side: number, thin: number) =>
      b.slab(
        colour,
        [
          [5, 1.05 + thin],
          [5 + side * (4.6 - thin * 1.4), 3.4 + thin * 0.3],
          [5, 9.4 - thin * 1.8],
        ],
        2 - thin * 0.3,
        3.6 + thin * 0.3,
        "z",
      );
    facet(p.body, -1, 0);
    facet(p.accent, 1, 0);
    b.slab(p.white, arc(5, 1.05, 2.8, 0, 180), 4, 6, "z");
    b.ball(p.white, [5, 5.3, 5], 1.45);
    b.move("throb", [5, 9.1, 2.8], (tip) => tip.ball(p.light, [5, 9.1, 2.8], 0.75, { glow: true }), { period: 2 });
  },
  voxels(v) {
    picture(v, [0, 3], 2, [
      "....ll....",
      "....bb....",
      "...bbbb...",
      "...bbbb...",
      "..bbbbbb..",
      ".bbbbbbbb.",
      "bbbbbbbbbb",
      ".bbbbbbbb.",
      "...bbbb...",
    ]);
    picture(v, [2, 6], 2, ["..ll..", "..ll..", "......", ".llll.", "llllll"]);
  },
});
