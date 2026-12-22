import { azureProduct } from "../../cloud.ts";
import { drum, drumVoxels } from "./drum.ts";

type Points = [number, number][];

const [WIDE, HIGH, STROKE] = [2.7, 4.2, 0.85];

/** The outline with every corner cut, which makes an S of a 5. */
const cut = (outline: Points, by: number): Points =>
  outline.flatMap(([x, y], i) => {
    const towards = ([u, v]: [number, number]): [number, number] => {
      const share = by / Math.hypot(u - x, v - y);
      return [x + (u - x) * share, y + (v - y) * share];
    };
    return [towards(outline.at(i - 1)!), towards(outline[(i + 1) % outline.length]!)];
  });

const S = (() => {
  const [low, high] = [(HIGH - STROKE) / 2, (HIGH + STROKE) / 2];
  const outline: Points = [
    [0, 0],
    [WIDE, 0],
    [WIDE, high],
    [STROKE, high],
    [STROKE, HIGH - STROKE],
    [WIDE, HIGH - STROKE],
    [WIDE, HIGH],
    [0, HIGH],
    [0, low],
    [WIDE - STROKE, low],
    [WIDE - STROKE, STROKE],
    [0, STROKE],
  ];
  return cut(outline, 0.35);
})();

/** Its ring is slit at the corner, where the tail covers it. */
const Q: Points = [
  [WIDE - 0.55, 0],
  [WIDE, 0.55],
  [WIDE, HIGH - 0.6],
  [WIDE - 0.6, HIGH],
  [0.6, HIGH],
  [0, HIGH - 0.6],
  [0, 0.6],
  [0.6, 0],
  [WIDE - 0.56, 0],
  [WIDE - STROKE - 0.01, STROKE],
  [STROKE, STROKE],
  [STROKE, HIGH - STROKE],
  [WIDE - STROKE, HIGH - STROKE],
  [WIDE - STROKE, STROKE],
];

const L: Points = [
  [0, 0],
  [2.3, 0],
  [2.3, STROKE],
  [STROKE, STROKE],
  [STROKE, HIGH],
  [0, HIGH],
];

/** The database drum behind the standing letters SQL. */
export const azureSqlDatabase = azureProduct({
  name: "Azure SQL Database",
  height: 10,
  draw(b, p) {
    drum(b, p, [5, 3.4], 3.1, 10);
    const letter = (outline: Points, x: number) =>
      b.slab(
        p.white,
        outline.map(([u, v]) => [u + x, v + 1.1]),
        5.9,
        7,
        "z",
      );
    letter(S, 0.6);
    letter(Q, 3.75);
    letter(L, 6.95);
    b.beam(p.white, [5.3, 2.4, 6.6], [6.5, 1.2, 6.6], 0.6);
  },
  voxels(v) {
    drumVoxels(v, 1, 0, 7, 9);
    v.paint("b", [0, 9], [5, 6], [1, 6]);
    const rows = ["lllb.lblll", "..lblllbl.", "lllbl.lbl.", "l..bl.lbl.", "lllblllbl."];
    rows.forEach((row, up) => v.paint("l", [0, 9], 6, up + 1, (x) => row[x] === "l"));
  },
});
