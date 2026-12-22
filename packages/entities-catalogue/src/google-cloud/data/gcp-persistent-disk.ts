import { googleCloudProduct } from "../../cloud.ts";
import { rounded } from "../../product.ts";
import { picture } from "../../picture.ts";

/** A hard disk on its end with the lid off: the platter turning under its arm. */
export const gcpPersistentDisk = googleCloudProduct({
  name: "Persistent Disk",
  height: 10,
  draw(b, p) {
    b.slab(p.body, rounded([1.7, 1], [8.3, 9.95], 0.9, 3), 2.2, 4.8, "z");
    b.cylinder(p.white, [5, 6.5, 4.8], 2.8, 0.3, { axis: "z" });
    b.move(
      "roll",
      [5, 6.5, 5],
      (platter) => {
        platter.cylinder(p.body, [5, 6.5, 5], 1.1, 0.3, { axis: "z" });
        for (const side of [-1, 1])
          platter.box(p.accent, [5 + side * 1.85 - 0.5, 6.3, 4.9], [5 + side * 1.85 + 0.5, 6.7, 5.05], { bevel: 0 });
      },
      { period: 2.4 },
    );
    b.beam(p.light, [7.3, 2.3, 5.2], [5.9, 5.9, 5.2], 0.55);
    b.cylinder(p.light, [7.2, 2.4, 5.1], 0.75, 0.6, { axis: "z" });
    b.box(p.white, [2.5, 1.9, 4.7], [5.3, 2.8, 4.95], { bevel: 0 });
  },
  voxels(v) {
    picture(v, [1, 4], 3, [
      "bbbbbbbb",
      "bbaaaabb",
      "baaaaaab",
      "baabbaab",
      "baabbaab",
      "baaaaaab",
      "bbaaalbb",
      "bbbbbblb",
      "bbbbbbbb",
    ]);
  },
});
