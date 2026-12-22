import { awsProduct } from "../../cloud.ts";
import { picture } from "../../google-cloud/picture.ts";
import { inset } from "../../shapes.ts";

const FLAME: [number, number][] = [
  [5.58, 1.1],
  [7.7, 1.1],
  [8.98, 2.6],
  [8.89, 4.7],
  [8.06, 6.4],
  [7.6, 5.4],
  [7.05, 7.6],
  [5.86, 9.8],
  [5.76, 7.4],
  [4.38, 5.2],
  [4.2, 2.7],
];

/** A brick wall with a fire burning before it. */
export const awsNetworkFirewall = awsProduct({
  name: "AWS Network Firewall",
  category: "security",
  height: 10,
  draw(b, p) {
    const [left, right, brick, course] = [0.5, 9.5, 3, 1.5];
    b.box(p.white, [left + 0.12, 1, 1.4], [right - 0.12, 6.9, 3.8], { bevel: 0 });
    for (let row = 0; row < 4; row++) {
      const y = 1.05 + row * course;
      for (let i = 0; i < 4; i++) {
        const from = left + (i - (row % 2) / 2) * brick;
        const [x0, x1] = [Math.max(left, from), Math.min(right, from + brick - 0.28)];
        if (x1 - x0 > 0.4) b.box(p.body, [x0, y, 1.1], [x1, y + course - 0.28, 4.1], { bevel: 0 });
      }
    }
    b.move(
      "bob",
      [6.5, 4.5, 5],
      (fire) => {
        fire.slab(p.accent, FLAME, 4.4, 5.6, "z");
        fire.slab(p.light, inset(FLAME, 0.36), 4.3, 5.75, "z");
      },
      { period: 1.4 },
    );
  },
  voxels(v) {
    v.paint("b", [0, 9], [1, 3], [1, 6]);
    v.paint("a", [0, 9], [1, 3], [1, 6], (x, _, z) => z % 2 === 0 || (x + (z % 4)) % 4 === 0);
    picture(v, [4, 5], 1, ["..l...", "..ll..", ".lll..", ".llll.", "llllll", "llllll", ".llll."]);
  },
});
