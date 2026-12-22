import { azureProduct } from "../../cloud.ts";
import { arc, chevron } from "../../shapes.ts";

/** A fort of two towers, a command prompt in its gate: smooth stone and battlements, where the firewall is flat brick. */
export const azureBastion = azureProduct({
  name: "Azure Bastion",
  height: 10,
  draw(b, p) {
    b.box(p.body, [2.6, 1, 1.8], [7.4, 6.6, 5], { bevel: 0 });
    for (const x of [3.3, 5.4]) b.box(p.body, [x, 6.5, 4], [x + 1.3, 7.6, 5], { bevel: 0 });
    for (const x of [0.3, 6.9]) {
      b.box(p.body, [x, 1, 1.2], [x + 2.8, 8, 5.6], { bevel: 0 });
      b.box(p.white, [x - 0.1, 7.7, 1.1], [x + 2.9, 8.4, 5.7], { bevel: 0 });
      for (const u of [0, 1.8])
        for (const z of [1.2, 4.5]) b.box(p.body, [x + u, 8.4, z], [x + u + 1, 9.9, z + 1.1], { bevel: 0 });
    }
    b.slab(p.white, [[2.9, 1], [7.1, 1], ...arc(5, 3.9, 2.1, 0, 180)], 4.8, 5.3, "z");
    b.slab(p.accent, [[3.3, 1], [6.7, 1], ...arc(5, 3.9, 1.7, 0, 180)], 4.9, 5.5, "z");
    b.slab(p.white, chevron(5.2, 2, 4.8, 1, 0.6), 5.3, 5.8, "z");
    b.move("blink", [5.9, 2.2, 5.6], (cursor) =>
      cursor.box(p.light, [5.3, 2, 5.4], [6.4, 2.5, 5.8], { glow: true, bevel: 0 }),
    );
  },
  voxels(v) {
    v.paint("b", [3, 6], [2, 4], [1, 6]).paint("b", [4, 5], 4, 7);
    for (const x of [0, 7]) {
      v.paint("b", [x, x + 2], [1, 5], [1, 8]).paint("l", [x, x + 2], [1, 5], 7);
      v.paint("b", [x, x + 2], [1, 5], 9, (u, y) => u !== x + 1 && y !== 3);
      v.paint(".", x + 1, [1, 5], 8).paint(".", [x, x + 2], 3, 8);
    }
    v.paint("l", [3, 6], 4, [1, 4]).paint("a", [4, 5], 4, [1, 3]);
  },
});
