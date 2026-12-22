import { azureProduct } from "../../cloud.ts";
import { picture } from "../../google-cloud/picture.ts";
import { inset } from "../../shapes.ts";

const BRACE: [number, number][] = [
  [3, 9.8],
  [1.9, 9.8],
  [1, 8.9],
  [1, 6.4],
  [0.1, 5.5],
  [1, 4.6],
  [1, 2.1],
  [1.9, 1.1],
  [3, 1.1],
  [3, 2.4],
  [2.3, 2.4],
  [2.3, 4.9],
  [1.7, 5.5],
  [2.3, 6.1],
  [2.3, 8.5],
  [3, 8.5],
];

/** A workflow, one step branching to two, between curly braces. */
export const azureLogicApps = azureProduct({
  name: "Azure Logic Apps",
  height: 10,
  draw(b, p) {
    for (const side of [(x: number) => x, (x: number) => 10 - x]) {
      const facing = (outline: [number, number][]) => outline.map(([x, y]): [number, number] => [side(x), y]);
      b.slab(p.body, facing(BRACE), 2.8, 4.4, "z");
      b.slab(p.white, facing(inset(BRACE, 0.25)), 2.7, 4.5, "z");
    }
    b.box(p.white, [4.7, 5, 3.4], [5.3, 7, 4], { bevel: 0 });
    b.box(p.white, [3.4, 4.8, 3.4], [6.6, 5.4, 4], { bevel: 0 });
    for (const x of [3.7, 6.3]) {
      b.box(p.white, [x - 0.3, 3, 3.4], [x + 0.3, 5.4, 4], { bevel: 0 });
      b.box(p.light, [x - 1, 1.9, 2.8], [x + 1, 3.9, 4.6], { bevel: 0.1 });
    }
    b.move("throb", [5, 7.4, 3.7], (step) => step.box(p.light, [3.9, 6.4, 2.8], [6.1, 8.4, 4.6], { glow: true }), {
      period: 1.8,
    });
  },
  voxels(v) {
    v.paint("b", [0, 9], [2, 3], [1, 9]);
    picture(v, [0, 4], 1, [
      ".ll....ll.",
      ".l..ll..l.",
      ".l..ll..l.",
      ".l..aa..l.",
      "l..aaaa..l",
      ".l.l..l.l.",
      ".l.l..l.l.",
      ".l......l.",
      ".ll....ll.",
    ]);
  },
});
