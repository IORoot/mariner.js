import { product } from "../../product.ts";

/** The fourth one: a ball of blue-grey cloth, standing in a ring of light. */
export const amazonEcho = product({
  name: "Amazon Echo",
  size: { width: 7, depth: 7, height: 7 },
  colours: { body: "#5d7690", accent: "#1f2830", light: "#31d3ff" },
  iconSlots: [{ name: "front", face: "front", u: 2, v: 2, width: 3, height: 3 }],
  draw(b, p) {
    b.cylinder(p.accent, [3.5, 0.12, 3.5], 2.5, 0.24);
    b.move("throb", [3.5, 0.45, 3.5], (part) => part.cylinder(p.light, [3.5, 0.5, 3.5], 2.75, 0.5, { glow: true }));
    b.ball(p.body, [3.5, 3.5, 3.5], 3.45);
    // Volume up and down, mute and action, on the crown.
    b.cylinder(p.accent, [3.5, 6.75, 3.5], 1.5, 0.4);
    for (const [dx, dz] of [
      [0.8, 0],
      [-0.8, 0],
      [0, 0.8],
      [0, -0.8],
    ] as const)
      b.cylinder(p.body, [3.5 + dx, 6.93, 3.5 + dz], 0.33, 0.12);
    // Behind: the power socket.
    b.cylinder(p.accent, [3.5, 2.3, 0.4], 0.5, 0.5, { axis: "z" });
  },
  voxels(v) {
    v.paint("l", [1, 5], [1, 5], 0);
    v.paint("b", [0, 6], [0, 6], [1, 6], (x, y, z) => (x - 3) ** 2 + (y - 3) ** 2 + (z - 3) ** 2 <= 12.25);
    v.paint("a", [2, 4], [2, 4], 6, (x, y) => (x + y) % 2 === 1);
  },
});
