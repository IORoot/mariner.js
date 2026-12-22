import { azureProduct } from "../../cloud.ts";
import { picture } from "../../google-cloud/picture.ts";
import { hoop } from "../../shapes.ts";
import { D, letter, N, S } from "../letters.ts";

/** A globe behind the standing letters DNS. */
export const azureDns = azureProduct({
  name: "Azure DNS",
  height: 10,
  draw(b, p) {
    const globe = [5, 6.6, 3.3] as const;
    b.cylinder(p.accent, [5, 2.4, 3.3], 1.2, 2.8);
    b.move(
      "bob",
      globe,
      (part) => {
        part.ball(p.body, globe, 3);
        hoop(part, p.light, globe, 3, 0.4, [0, 1, 0]);
        hoop(part, p.light, globe, 3, 0.4, [1, 0, -0.2]);
      },
      { period: 5 },
    );
    for (const [outline, x] of [
      [D, 0.55],
      [N, 3.65],
      [S, 6.75],
    ] as const)
      b.slab(p.white, letter(outline, x, 1.1), 5.9, 7, "z");
  },
  voxels(v) {
    v.paint("b", [1, 8], [0, 5], [2, 9], (x, y, z) => Math.hypot(x - 4.5, (y - 2.5) * 1.2, z - 5.6) < 4);
    v.paint("l", [1, 8], [0, 5], [6, 9], (x, y, z) => {
      const from = Math.hypot(x - 4.5, (y - 2.5) * 1.2, z - 5.6);
      return from < 4 && from > 2.7 && z === 7;
    });
    v.paint("b", [0, 9], [5, 6], [1, 5]);
    picture(v, [0, 6], 1, ["llb.llb.ll", "lbl.lbl.lb", "lbl.lbl.ll", "lbl.lbl.bl", "llb.lbl.ll"]);
  },
});
