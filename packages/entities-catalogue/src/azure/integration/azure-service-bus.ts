import { azureProduct } from "../../cloud.ts";
import { picture } from "../../google-cloud/picture.ts";

/** Messages waiting in line, one behind another. */
export const azureServiceBus = azureProduct({
  name: "Azure Service Bus",
  height: 10,
  draw(b, p) {
    const envelope = (y: number, z: number, move = b) => {
      move.box(p.body, [0.5, y, z], [9.5, y + 5.4, z + 1], { bevel: 0.08 });
      move.box(p.white, [0.8, y + 0.3, z + 0.1], [9.2, y + 5.1, z + 1.1], { bevel: 0 });
      for (const side of [-1, 1]) move.beam(p.accent, [5 + side * 4, y + 4.8, z + 1.1], [5, y + 2.1, z + 1.1], 0.6);
    };
    b.box(p.accent, [3.5, 1, 0.8], [6.5, 4.4, 4.4], { bevel: 0 });
    envelope(4.5, 0.6);
    envelope(2.9, 2.6);
    b.move("bob", [5, 4, 5.2], (next) => envelope(1.35, 4.6, next), { period: 2.4 });
  },
  voxels(v) {
    v.paint("l", [0, 9], 1, [1, 9]).paint("b", [0, 9], [2, 3], [1, 8]);
    v.paint("l", [0, 9], 3, [1, 8]).paint("b", [0, 9], 4, [1, 6]);
    picture(v, [0, 5], 1, ["bllllllllb", "lbllllllbl", "llbllllbll", "lllbllblll", "llllbbllll", "llllllllll"]);
  },
});
