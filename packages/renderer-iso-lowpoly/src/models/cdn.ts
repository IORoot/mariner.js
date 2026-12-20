/** A turning globe wired to copies at the corners: the same content, everywhere. */
import { DARK, METAL, model, shade } from "./kit.ts";

const CORNERS = [
  [0, 0],
  [10, 0],
  [0, 10],
  [10, 10],
] as const;

export const cdn = model([13, 12, 13], (kit, { body, accent, light }) => {
  kit.box(DARK, [3.5, 0, 3.5], [9.5, 0.7, 9.5], { bevel: 0.3 });
  // Diagonal wires.
  kit.prism(
    accent,
    [
      [1.2, 2],
      [2, 1.2],
      [11.8, 11],
      [11, 11.8],
    ],
    0,
    0.35,
    { axis: "y", bevel: 0 },
  );
  kit.prism(
    accent,
    [
      [11, 1.2],
      [11.8, 2],
      [2, 11.8],
      [1.2, 11],
    ],
    0,
    0.35,
    { axis: "y", bevel: 0 },
  );
  for (const [x, z] of CORNERS) {
    kit.box(DARK, [x, 0, z], [x + 3, 0.6, z + 3], { bevel: 0.2 });
    kit.box(body, [x + 0.3, 0.5, z + 0.3], [x + 2.7, 2.4, z + 2.7], { bevel: 0.35 });
    kit.box(METAL, [x + 0.6, 2.3, z + 0.6], [x + 2.4, 2.7, z + 2.4]);
  }
  kit.part(
    "led:edges",
    [6.5, 3, 6.5],
    (led) => {
      for (const [x, z] of CORNERS) led.box(light, [x + 1, 2.65, z + 1], [x + 2, 3.05, z + 2], { glow: true });
    },
    { period: 1.4 },
  );
  kit.cylinder(METAL, [6.5, 1.5, 6.5], 0.8, 2, { sides: 10 });
  kit.cylinder(accent, [6.5, 2.3, 6.5], 2, 0.6);

  // The globe: meridians and lands turn with it.
  kit.part("dish:globe", [6.5, 7.1, 6.5], (globe) => {
    globe.ball(body, [6.5, 7.1, 6.5], 4.7);
    for (const axis of ["x", "z"] as const) globe.ring(METAL, [6.5, 7.1, 6.5], 4.72, 0.14, { axis });
    globe.ring(light, [6.5, 7.1, 6.5], 4.75, 0.2, { glow: true });
    // Continents: flattened blobs sitting on the surface.
    for (const [around, up, size] of [
      [30, 30, 1.7],
      [55, -10, 1.2],
      [140, -30, 1.5],
      [215, 25, 1.9],
      [300, -20, 1.4],
      [330, 50, 1],
    ]) {
      const [a, b] = [(around! * Math.PI) / 180, (up! * Math.PI) / 180];
      const r = 4.7 - size! * 0.45;
      globe.ball(
        shade("#3ddc84", -0.1),
        [6.5 + r * Math.cos(b) * Math.sin(a), 7.1 + r * Math.sin(b), 6.5 + r * Math.cos(b) * Math.cos(a)],
        size! * 0.6,
      );
    }
  });
});
