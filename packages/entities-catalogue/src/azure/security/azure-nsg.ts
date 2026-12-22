import { azureProduct } from "../../cloud.ts";
import { picture } from "../../google-cloud/picture.ts";
import { inset } from "../../shapes.ts";

const SHIELD: [number, number][] = [
  [5, 9.9],
  [6.8, 9.1],
  [9.2, 8.7],
  [9.1, 5.6],
  [8.2, 3.6],
  [6.8, 2.1],
  [5, 1.05],
  [3.2, 2.1],
  [1.8, 3.6],
  [0.9, 5.6],
  [0.8, 8.7],
  [3.2, 9.1],
];

/** A shield, half of it dark, with a lit boss. */
export const azureNsg = azureProduct({
  name: "Azure Network Security Group",
  height: 10,
  draw(b, p) {
    b.slab(p.body, SHIELD, 2.8, 4.6, "z");
    b.slab(p.white, inset(SHIELD, 0.5), 2.7, 4.7, "z");
    const right = inset(SHIELD, 0.95).filter(([x]) => x > 4.9);
    b.slab(p.body, right, 2.6, 4.8, "z");
    b.cylinder(p.accent, [5, 6, 3.7], 1.75, 2.4, { axis: "z" });
    b.move("throb", [5, 6, 4.9], (boss) => boss.ball(p.light, [5, 6, 4.9], 1.1, { glow: true }), { period: 2.4 });
  },
  voxels(v) {
    picture(v, [0, 4], 2, [
      "lllllllll",
      "lbblllbbl",
      "lbbbbbbbl",
      "lbbblbbbl",
      "lbbbbbbbl",
      ".lbbbbbl.",
      ".lbbbbbl.",
      "..lbbbl..",
      "...lll...",
    ]);
  },
});
