import { awsProduct } from "../../cloud.ts";
import { arc, frame } from "../../shapes.ts";

/** A loudhailer: one message to everyone listening. */
export const awsSns = awsProduct({
  name: "Amazon Simple Notification Service",
  category: "integration",
  height: 10,
  draw(b, p) {
    const along = (x: number) => [x, 6, 3.8] as const;
    b.box(p.accent, [1.6, 1, 3.2], [2.8, 5.4, 4.4], { bevel: 0.1 });
    b.cylinder(p.white, along(0.9), 1.3, 1.2, { axis: "x" });
    for (let i = 0; i < 7; i++) b.cylinder(p.body, along(1.7 + i * 0.55), 1.1 + i * 0.26, 0.57, { axis: "x" });
    b.cylinder(p.white, along(5.4), 2.9, 0.4, { axis: "x" });
    b.cylinder(p.dark, along(5.5), 2.4, 0.4, { axis: "x" });
    b.move(
      "blink",
      along(8),
      (sound) => {
        for (const radius of [4, 5.8])
          sound.slab(p.light, frame(arc(4, 6, radius, -36, 36), arc(4, 6, radius - 0.8, -36, 36)), 3.3, 4.3, "z");
      },
      { period: 1.6 },
    );
  },
  voxels(v) {
    const from = (y: number, z: number) => Math.hypot(y - 3, z - 6);
    v.paint("a", 1, 3, [1, 4]);
    v.paint("b", [0, 5], [0, 6], [2, 9], (x, y, z) => from(y, z) < 1.2 + Math.max(0, x - 1) * 0.6);
    v.paint("a", 5, [0, 6], [2, 9], (_, y, z) => from(y, z) < 2.3);
    v.paint("l", 7, 3, [5, 7]);
    v.paint("l", 9, 3, [4, 8]);
  },
});
