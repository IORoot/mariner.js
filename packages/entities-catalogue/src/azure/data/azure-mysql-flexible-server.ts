import { azureProduct } from "../../cloud.ts";
import { round } from "../../product.ts";
import { drum, drumVoxels } from "./drum.ts";

/** MySQL's own blue, with its orange for the band. */
const SEA = "#00758f";

/** The database drum in MySQL's colours, a band round it that flexes as it turns. */
export const azureMysqlFlexibleServer = azureProduct({
  name: "Azure Database for MySQL flexible server",
  height: 10,
  draw(b, p) {
    const [x, z] = [5, 3.6];
    drum(b, { ...p, body: SEA, light: p.amber }, [x, z], 2.9, 10);
    b.move(
      "spin",
      [x, 5, z],
      (band) => {
        const at = (i: number) => {
          const angle = (i / 36) * 2 * Math.PI;
          return [x + Math.cos(angle) * 3.05, 4.8 + Math.sin(angle * 3) * 1.6, z + Math.sin(angle) * 3.05] as const;
        };
        for (let i = 0; i < 36; i++) band.beam(p.amber, at(i), at(i + 1), 0.7);
      },
      { period: 8 },
    );
  },
  voxels(v) {
    drumVoxels(v, 1, 0, 7, 9);
    // The band, up and down round the drum.
    v.paint("a", [0, 9], [0, 7], [2, 7], (x, y, z) => {
      const wave = [3, 4, 5, 6, 5, 4][(x + y) % 6]!;
      return (z === wave || z === wave - 1) && round(x, y, 1, 0, 7, 7) && !round(x, y, 2, 1, 5, 5);
    });
  },
});
