import { azureProduct } from "../../cloud.ts";
import { round } from "../../product.ts";

/** A funnel: many packets arrive, only what the rule lets through leaves. */
export const azureNsgRule = azureProduct({
  name: "Azure NSG rule",
  height: 10,
  draw(b, p) {
    const [x, z] = [5, 3.6];
    const steps = 12;
    for (let i = 0; i < steps; i++)
      b.cylinder(p.body, [x, 4.1 + (i + 0.5) * 0.3, z], 0.85 + (i * 2.45) / (steps - 1), 0.32);
    b.cylinder(p.body, [x, 3, z], 0.85, 2.4);
    b.cylinder(p.light, [x, 7.95, z], 3.4, 0.5);
    b.cylinder(p.accent, [x, 8.2, z], 2.9, 0.1);
    const packet = (colour: string, at: readonly [number, number, number], fall: number, period: number) =>
      b.move("slide", at, (part) => part.ball(colour, at, 0.65, { glow: true }), { period, by: [0, -fall, 0] });
    packet(p.green, [3.9, 9.35, z], 0.9, 2);
    packet(p.red, [6.3, 9.35, z + 0.5], 0.9, 2.6);
    packet(p.green, [x, 2.2, z + 1.4], 0.6, 1.6);
  },
  voxels(v) {
    v.paint("b", [4, 5], [3, 4], [1, 3]);
    for (const [z, from, across] of [
      [4, 3, 4],
      [5, 2, 6],
      [6, 2, 6],
      [7, 1, 8],
      [8, 1, 8],
    ] as const)
      v.paint(z === 8 ? "l" : "b", [0, 9], [0, 6], z, (x, y) => round(x, y, from, from - 1, across, across));
    // Open at the top.
    v.paint("a", [0, 9], [0, 6], 8, (x, y) => round(x, y, 2, 1, 6, 6));
  },
});
