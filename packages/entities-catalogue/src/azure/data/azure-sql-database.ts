import { azureProduct } from "../../cloud.ts";
import { L, letter, Q, S } from "../letters.ts";
import { drum, drumVoxels } from "./drum.ts";

/** The database drum behind the standing letters SQL. */
export const azureSqlDatabase = azureProduct({
  name: "Azure SQL Database",
  height: 10,
  draw(b, p) {
    drum(b, p, [5, 3.4], 3.1, 10);
    for (const [outline, x] of [
      [S, 0.6],
      [Q, 3.75],
      [L, 6.95],
    ] as const)
      b.slab(p.white, letter(outline, x, 1.1), 5.9, 7, "z");
    b.beam(p.white, [5.3, 2.4, 6.6], [6.5, 1.2, 6.6], 0.6);
  },
  voxels(v) {
    drumVoxels(v, 1, 0, 7, 9);
    v.paint("b", [0, 9], [5, 6], [1, 6]);
    const rows = ["lllb.lblll", "..lblllbl.", "lllbl.lbl.", "l..bl.lbl.", "lllblllbl."];
    rows.forEach((row, up) => {
      v.paint("l", [0, 9], 6, up + 1, (x) => row[x] === "l");
    });
  },
});
