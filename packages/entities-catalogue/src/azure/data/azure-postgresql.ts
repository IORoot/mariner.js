import { azureProduct } from "../../cloud.ts";
import { rounded } from "../../product.ts";
import { drum, drumVoxels } from "./drum.ts";

/** The database drum with an elephant's head: ears out past its sides, trunk down to the deck. */
export const azurePostgresql = azureProduct({
  name: "Azure Database for PostgreSQL",
  height: 10,
  draw(b, p) {
    drum(b, p, [5, 3.3], 3, 10);
    for (const x of [0.3, 6.2]) b.slab(p.light, rounded([x, 3.6], [x + 3.5, 8.2], 1.6), 5, 5.8, "z");
    b.slab(p.white, rounded([2.9, 3.9], [7.1, 8.3], 1.7), 5.5, 6.6, "z");
    b.slab(
      p.white,
      [
        [4, 5],
        [4.1, 2.2],
        [4.9, 1.1],
        [7.3, 1.1],
        [7.3, 2.2],
        [5.9, 2.3],
        [6, 5],
      ],
      6,
      7,
      "z",
    );
    for (const x of [3.8, 6.2]) b.ball(p.dark, [x, 6.2, 6.6], 0.38);
  },
  voxels(v) {
    drumVoxels(v, 1, 0, 7, 9);
    const rows = ["....llll..", "....ll....", "....ll....", ".l.llll.l.", "llbllllbll", "llbbllbbll", "llbllllbll"];
    rows.forEach((row, up) => {
      v.paint("l", [0, 9], [5, 6], up + 1, (x) => row[x] === "l");
      v.paint("b", [0, 9], [5, 6], up + 1, (x) => row[x] === "b");
    });
  },
});
