import { awsProduct } from "../../cloud.ts";
import { picture } from "../../google-cloud/picture.ts";
import { chevron, inset } from "../../shapes.ts";

const CLOSE = chevron(9.7, 2.6, 8.6, 2.3, 1.3);

const SLASH: [number, number][] = [
  [3.7, 1.7],
  [4.8, 1.7],
  [6.3, 9.8],
  [5.2, 9.8],
];

/** The brackets and slash of code, standing as a gate. */
export const awsApiGateway = awsProduct({
  name: "Amazon API Gateway",
  category: "network",
  height: 10,
  draw(b, p) {
    b.box(p.body, [0.5, 1, 2.9], [9.5, 1.7, 4.7], { bevel: 0 });
    for (const bracket of [CLOSE, CLOSE.map(([x, y]): [number, number] => [10 - x, y])]) {
      b.slab(p.body, bracket, 3.1, 4.5, "z");
      b.slab(p.white, inset(bracket, 0.32), 3, 4.6, "z");
    }
    b.move("bob", [5, 5.4, 3.8], (slash) => slash.slab(p.light, SLASH, 3.5, 4.2, "z"), { period: 2.4 });
  },
  voxels(v) {
    // Free-standing they would be all steps, so they are inlaid in a block. There is no room for the slash.
    picture(v, [0, 4], 2, [
      ".bbbbbbbb.",
      "bbbbbbbbbb",
      "bbllbbllbb",
      "bllbbbbllb",
      "llbbbbbbll",
      "bllbbbbllb",
      "bbllbbllbb",
      "bbbbbbbbbb",
      ".bbbbbbbb.",
    ]);
  },
});
