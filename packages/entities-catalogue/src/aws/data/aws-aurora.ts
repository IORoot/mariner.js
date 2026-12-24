import { awsProduct } from "../../cloud.ts";
import { inset } from "../../shapes.ts";
import { drum, drumSkin } from "./drum.ts";

/** A star of four points. */
const sparkle = (x: number, y: number, radius: number) =>
  Array.from({ length: 8 }, (_, i): [number, number] => {
    const [angle, out] = [(i * Math.PI) / 4, i % 2 ? radius * 0.42 : radius];
    return [x + Math.cos(angle) * out, y + Math.sin(angle) * out];
  });

/** A database under a great star and a small one. */
export const awsAurora = awsProduct({
  name: "Amazon Aurora",
  category: "database",
  height: 10,
  draw(b, p) {
    drum(b, p, [5, 3.6], 3.3, [1, 3.3], 1);
    const star = sparkle(5.7, 6.45, 3.5);
    b.slab(p.body, star, 3.4, 4.4, "z");
    b.slab(p.white, inset(star, 0.3), 3.3, 4.5, "z");
    b.move("throb", [1.9, 8.2, 4], (small) => small.slab(p.light, sparkle(1.9, 8.2, 1.7), 3.5, 4.3, "z"), {
      period: 1.8,
    });
  },
  voxels(v) {
    drumSkin(v, 3);
    // Five points here: with four it is a cross.
    const rows = ["ll...ll", ".ll.ll.", ".lllll.", "lllllll", "..lll..", "...l..."];
    rows.forEach((row, up) => {
      v.paint("l", [2, 8], 3, up + 4, (x) => row[x - 2] === "l");
    });
  },
});
