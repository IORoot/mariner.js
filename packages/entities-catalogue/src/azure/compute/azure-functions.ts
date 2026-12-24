import { azureProduct } from "../../cloud.ts";
import { chevron } from "../../shapes.ts";

const BOLT: [number, number][] = [
  [4.2, 9.9],
  [7, 9.9],
  [5.7, 6.7],
  [7.3, 6.7],
  [3.7, 1.1],
  [4.5, 5],
  [2.7, 5],
];

/** A yellow bolt between the angle brackets of code. */
export const azureFunctions = azureProduct({
  name: "Azure Functions",
  height: 10,
  draw(b, p) {
    const bracket = (thin: number) => chevron(9.8 - thin, 1.8 + thin, 8.6 - thin, 2.2, 1.3 - thin * 2);
    for (const side of [(x: number) => x, (x: number) => 10 - x]) {
      const facing = (thin: number) => bracket(thin).map(([x, y]): [number, number] => [side(x), y]);
      b.slab(p.accent, facing(0), 2.8, 4.4, "z");
      b.slab(p.light, facing(0.3), 2.7, 4.5, "z");
    }
    b.move("bob", [5, 5.5, 3.6], (bolt) => bolt.slab(p.amber, BOLT, 2.6, 4.8, "z"), { period: 3 });
  },
  voxels(v) {
    // Loose brackets turn into steps: the space between them is filled in, and the bolt stands before it.
    v.paint("b", [0, 9], [2, 3], [1, 8], (x, _, z) => Math.abs(x - 4.5) + Math.abs(z - 4.5) < 6);
    const rows = [
      "...l......",
      "....l.....",
      "....ll....",
      ".....ll...",
      "...lllll..",
      "...ll.....",
      "....ll....",
      "....ll....",
      ".....ll...",
    ];
    rows.forEach((row, up) => {
      v.paint("l", [0, 9], [4, 5], up + 1, (x) => row[x] === "l");
    });
  },
});
