import { azureProduct } from "../../cloud.ts";
import { picture } from "../../picture.ts";
import { arc } from "../../shapes.ts";

const [X, Y] = [5, 5.3];

/** An arrow chasing its own tail: most of a ring, and a head where it ends. */
const AGAIN: [number, number][] = [...arc(X, Y, 2.8, 30, 300), ...arc(X, Y, 1.7, 30, 300).reverse()];
const HEAD: [number, number][] = (
  [
    [3.5, 300],
    [2.25, 345],
    [1, 300],
  ] as const
).map(([radius, degrees]) => [
  X + Math.cos((degrees * Math.PI) / 180) * radius,
  Y + Math.sin((degrees * Math.PI) / 180) * radius,
]);

/** A square safe, the circling arrow of a backup on its face: Key Vault's is a round door. */
export const azureRecoveryServicesVault = azureProduct({
  name: "Azure Recovery Services vault",
  height: 10,
  draw(b, p) {
    for (const x of [1.3, 7.3]) b.box(p.accent, [x, 1, 2], [x + 1.4, 1.7, 4.4], { bevel: 0.1 });
    b.box(p.body, [0.7, 1.5, 1.6], [9.3, 9.5, 4.8], { bevel: 0.35 });
    b.box(p.white, [1.4, 2.1, 4.7], [8.6, 8.8, 5.1], { bevel: 0.15 });
    b.move(
      "roll",
      [X, Y, 5.4],
      (arrow) => {
        arrow.slab(p.body, AGAIN, 5, 5.6, "z");
        arrow.slab(p.body, HEAD, 5, 5.6, "z");
      },
      { period: 6 },
    );
    b.ball(p.light, [X, Y, 5.3], 0.7, { glow: true });
  },
  voxels(v) {
    v.paint("b", [0, 9], [2, 4], [1, 8]);
    picture(v, [1, 5], 1, ["llllllll", "llbbbbll", "lbllllbl", "lbllblbl", "lblllbbb", "llbbbbll", "llllllll"], 2);
  },
});
