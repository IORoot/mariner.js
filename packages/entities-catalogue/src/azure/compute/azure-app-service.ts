import { azureProduct } from "../../cloud.ts";
import { hoop } from "../../shapes.ts";

/** A globe wrapped in a web of lines, with a site at each crossing. */
export const azureAppService = azureProduct({
  name: "Azure App Service",
  height: 9,
  draw(b, p) {
    const [x, y, z, radius] = [5, 5.5, 3.9, 3.3];
    b.cylinder(p.accent, [x, 1.6, z], 1.7, 1.2);
    b.ball(p.body, [x, y, z], radius);
    hoop(b, p.white, [x, y, z], radius, 0.45, [0.5, 1, -0.4]);
    hoop(b, p.white, [x, y, z], radius, 0.45, [1, -0.45, -0.35]);
    const site = (dx: number, dy: number, dz: number, size: number, period: number) => {
      const reach = radius / Math.hypot(dx, dy, dz);
      const at = [x + dx * reach, y + dy * reach, z + dz * reach] as const;
      b.move("throb", at, (part) => part.ball(p.light, at, size, { glow: true }), { period });
    };
    site(-0.5, 0.45, 0.8, 0.95, 2.4);
    site(0.9, 0.3, 0.55, 0.8, 3);
    site(0.4, -0.55, 0.8, 0.7, 3.6);
  },
  voxels(v) {
    v.paint("a", [3, 6], [2, 5], 1);
    const from = (x: number, y: number, z: number) => Math.hypot(x - 4.5, y - 3.2, z - 5);
    v.paint("b", [1, 8], [0, 6], [1, 8], (x, y, z) => from(x, y, z) < 3.9);
    // Two lines round it, crossing at the front.
    v.paint(
      "l",
      [1, 8],
      [0, 6],
      [2, 8],
      (x, y, z) => from(x, y, z) < 3.9 && from(x, y, z) > 2.7 && (z === 5 || x === 4),
    );
  },
});
