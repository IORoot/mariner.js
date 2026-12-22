import { azureProduct } from "../../cloud.ts";
import { picture } from "../../google-cloud/picture.ts";
import { arc, frame } from "../../shapes.ts";

/** The round door of a vault, a golden key before it. */
export const azureKeyVault = azureProduct({
  name: "Azure Key Vault",
  height: 10,
  draw(b, p) {
    b.box(p.accent, [2.4, 1, 1.8], [7.6, 2.2, 4.4], { bevel: 0.1 });
    b.cylinder(p.body, [5, 5.5, 3.1], 4.4, 2, { axis: "z" });
    b.cylinder(p.white, [5, 5.5, 3.1], 3.9, 2.2, { axis: "z" });
    b.cylinder(p.accent, [5, 5.5, 3.1], 3.5, 2.4, { axis: "z" });
    b.move(
      "bob",
      [5, 5.5, 5],
      (key) => {
        key.slab(p.amber, frame(arc(5, 7, 1.7), arc(5, 7, 0.85)), 4.4, 5.2, "z");
        key.box(p.amber, [4.55, 2.2, 4.4], [5.45, 5.5, 5.2], { bevel: 0 });
        for (const y of [2.2, 3.7]) key.box(p.amber, [5.4, y, 4.4], [6.7, y + 0.8, 5.2], { bevel: 0 });
      },
      { period: 4 },
    );
  },
  voxels(v) {
    v.paint("b", [0, 9], [2, 3], [1, 9], (x, _, z) => Math.hypot(x - 4.5, z - 5) < 4.9);
    picture(v, [3, 4], 1, [".ll.", "l..l", "l..l", ".ll.", ".l..", ".lll", ".l..", ".lll"]);
  },
});
