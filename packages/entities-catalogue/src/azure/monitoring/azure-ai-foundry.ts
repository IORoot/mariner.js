import { azureProduct } from "../../cloud.ts";
import { picture } from "../../google-cloud/picture.ts";
import { inset, sparkle } from "../../shapes.ts";

const ANVIL: [number, number][] = [
  [2, 1],
  [8.4, 1],
  [8.4, 1.7],
  [7, 2],
  [7, 2.4],
  [9.7, 2.8],
  [9.7, 4],
  [0.3, 4],
  [2.4, 2.8],
  [3.4, 2.4],
  [3.4, 2],
  [2, 1.7],
];

/** Wider than it is high, as it is seen from one side. */
const SPARK = sparkle(0, 0, 2.95).map(([x, y]): [number, number] => [5 + x * 1.4, 6.95 + y]);

/** The spark of AI over a foundry's anvil. */
export const azureAiFoundry = azureProduct({
  name: "Azure AI Foundry",
  height: 10,
  draw(b, p) {
    b.slab(p.accent, ANVIL, 2, 5, "z");
    b.move(
      "bob",
      [5, 6.95, 3.5],
      (spark) => {
        spark.slab(p.body, SPARK, 2.9, 4, "z");
        spark.slab(p.light, inset(SPARK, 0.22), 2.8, 4.1, "z");
      },
      { period: 2.4 },
    );
  },
  voxels(v) {
    v.paint("a", [2, 8], [2, 5], 1)
      .paint("a", [4, 6], [3, 4], 2)
      .paint("a", [2, 9], [2, 5], 3)
      .paint("a", [0, 1], [3, 4], 3);
    picture(v, [2, 4], 2, ["...l...", "...l...", "..lll..", "lllllll", "..lll..", "...l..."], 4);
  },
});
