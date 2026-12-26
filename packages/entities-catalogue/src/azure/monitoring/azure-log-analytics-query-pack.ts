import { azureProduct } from "../../cloud.ts";
import { picture } from "../../picture.ts";
import { arc, frame } from "../../shapes.ts";

/** A pile of pages, a magnifying glass over them: queries kept to be run again. */
export const azureLogAnalyticsQueryPack = azureProduct({
  name: "Azure Log Analytics query pack",
  height: 10,
  draw(b, p) {
    for (const [i, x] of [0.5, 1.3, 0.7].entries()) {
      const y = 1 + i * 1.1;
      b.box(i % 2 ? p.light : p.body, [x, y, 0.8], [x + 7.6, y + 0.45, 6.6], { bevel: 0 });
      b.box(p.white, [x, y + 0.4, 0.8], [x + 7.6, y + 1, 6.6], { bevel: 0.05 });
    }
    for (const [i, z] of [1.6, 2.9, 4.2, 5.5].entries())
      b.box(p.accent, [1.4, 4.15, z], [i % 2 ? 5.4 : 7.4, 4.3, z + 0.5], { bevel: 0 });
    b.move(
      "bob",
      [4.6, 7.2, 4],
      (glass) => {
        glass.slab(p.light, arc(4.3, 7.4, 1.8), 3.8, 4.1, "z");
        glass.slab(p.body, frame(arc(4.3, 7.4, 2.5), arc(4.3, 7.4, 1.7)), 3.5, 4.5, "z");
        glass.beam(p.accent, [6, 5.9, 4], [8.6, 4.8, 4], 1.1);
      },
      { period: 4 },
    );
  },
  voxels(v) {
    for (const [z, key, x] of [
      [1, "b", 0],
      [2, "l", 1],
      [3, "b", 0],
    ] as const)
      v.paint(key, [x, x + 7], [0, 6], z);
    v.paint("a", [1, 6], [1, 5], 3, (_, y) => y % 2 === 1);
    picture(v, [2, 4], 1, [".bbbb.", "bllllb", "bllllb", "bllllb", ".bbbbaa", "......a"], 4);
  },
});
