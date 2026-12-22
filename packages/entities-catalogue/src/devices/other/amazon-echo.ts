import { product } from "../../product.ts";

/** The fourth one: a ball of charcoal cloth, standing in a ring of light. */
export const amazonEcho = product({
  name: "Amazon Echo",
  size: { width: 9, depth: 9, height: 9 },
  colours: { body: "#2b2d30", accent: "#b4bac3", light: "#31d3ff" },
  iconSlots: [{ name: "front", face: "front", u: 3, v: 3, width: 3, height: 3 }],
  draw(b, p) {
    const x = 4.5;
    b.cylinder(p.accent, [x, 0.15, x], 3.1, 0.3);
    b.move("throb", [x, 0.6, x], (part) => part.cylinder(p.light, [x, 0.65, x], 3.45, 0.7, { glow: true }));
    b.ball(p.body, [x, 4.5, x], 4.45);
    // Volume up and down, mute and action, on the crown.
    b.cylinder(p.body, [x, 8.75, x], 1.6, 0.3);
    for (const [dx, dz] of [
      [0.9, 0],
      [-0.9, 0],
      [0, 0.9],
      [0, -0.9],
    ] as const)
      b.cylinder(p.accent, [x + dx, 8.93, x + dz], 0.4, 0.14);
    // Behind: the power socket.
    b.cylinder(p.accent, [x, 3, 0.45], 0.6, 0.6, { axis: "z" });
  },
  voxels(v) {
    const ball = (x: number, y: number, z: number) => (x - 4) ** 2 + (y - 4) ** 2 + (z - 4) ** 2 <= 20.25;
    v.paint("b", [0, 8], [0, 8], [1, 8], ball);
    v.paint("l", [0, 8], [0, 8], 0, (x, y) => (x - 4) ** 2 + (y - 4) ** 2 <= 11);
    v.paint("a", [3, 5], [3, 5], 8, (x, y) => (x + y) % 2 === 1);
  },
});
