/** Database, cache, bucket and queue. */
import type { Point } from "../../kit.ts";
import type { Model } from "../../style.ts";
import {
  circle,
  DARK,
  frame,
  front,
  paints,
  panel,
  planks,
  plinth,
  right,
  roof,
  rounds,
  stipple,
  stroke,
  top,
  walls,
  bricks,
  window,
} from "./draw.ts";

/** Three stone drums stacked, each with its mouldings and slit windows. */
export const database: Model = (kit, { body, accent, light }, theme) => {
  const paint = paints(theme);
  plinth(kit, paint, 0, 0, 7, 7);
  const [c, r] = [3.5, 2.8];
  for (let drum = 0; drum < 3; drum++) {
    const y = 0.9 + drum * 2.45;
    kit.cylinder(paint.wash(body!), [c, y + 1.1, c], r, 2.2, { sides: 40 });
    kit.cylinder(paint.deep(accent!), [c, y + 2.32, c], r + 0.25, 0.26, { sides: 40 });
    rounds(kit, c, c, r, y, y + 2.1, 0.35);
    for (const angle of [-0.15, 0.95]) {
      const [x, z] = [c + Math.sin(angle) * r, c + Math.cos(angle) * r];
      kit.cylinder(paint.paper, [x, y + 1.1, z], 0.45, 0.3, { axis: angle > 0.8 ? "x" : "z", sides: 10 });
      const slit = (part: Parameters<Model>[0]) =>
        part.cylinder(angle > 0.8 ? DARK : paint.deep(light!), [x, y + 1.1, z], 0.28, 0.42, {
          axis: angle > 0.8 ? "x" : "z",
          sides: 10,
        });
      if (angle > 0.8) slit(kit);
      else kit.animate("blink", [x, y + 1.1, z], slit, { period: 1.8 + drum * 0.7 });
    }
  }
  // The lid: rings, a hatch and a little vent.
  for (const radius of [2.2, 1.5]) kit.line(circle(c, 8.3, c, radius));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    kit.line([
      [c + Math.sin(a) * 1.5, 8.3, c + Math.cos(a) * 1.5],
      [c + Math.sin(a) * 2.2, 8.3, c + Math.cos(a) * 2.2],
    ]);
  }
  kit.cylinder(paint.stone, [c, 8.55, c], 0.9, 0.5);
  kit.cylinder(paint.deep(accent!), [c, 9.05, c], 1.1, 0.6, { top: 0.15 });
  kit.sphere(DARK, [c, 9.45, c], 0.18);
  // A ladder up the front.
  const x = (u: number): Point[] => [
    [u, 0.9, 6.75],
    [u, 8.6, 6.55],
  ];
  kit.tube(paint.wood, x(1.9), 0.09);
  kit.tube(paint.wood, x(2.7), 0.09);
  for (let y = 1.4; y < 8.4; y += 0.55)
    kit.tube(
      paint.wood,
      [
        [1.9, y, 6.72 - y * 0.02],
        [2.7, y, 6.72 - y * 0.02],
      ],
      0.06,
    );
};

/** A squat strongroom struck by its own lightning: the same store, but fast. */
export const cache: Model = (kit, { body, accent, light }, theme) => {
  const paint = paints(theme);
  plinth(kit, paint, 0, 0, 12, 6);
  kit.box(paint.wash(body!), [1.2, 0.9, 0.8], [10.8, 4.4, 5.2]);
  for (const [face, from, to] of walls([1.2, 0.9, 0.8], [10.8, 4.4, 5.2])) bricks(kit, face, from, 0.9, to, 4.4, 0.28);
  kit.box(paint.stone, [0.9, 4.4, 0.5], [11.1, 5, 5.5]);
  for (let u = 1.3; u < 11; u += 1.2)
    stroke(kit, front(5.5), [
      [u, 4.45],
      [u + 0.1, 4.95],
    ]);
  // The vault door, with its wheel.
  kit.cylinder(paint.deep(accent!), [6, 2.6, 5.3], 1.55, 0.3, { axis: "z" });
  kit.cylinder(paint.paper, [6, 2.6, 5.45], 1.1, 0.3, { axis: "z" });
  kit.animate(
    "roll",
    [6, 2.6, 5.72],
    (wheel) => {
      wheel.torus(DARK, [6, 2.6, 5.72], 0.55, 0.1, { axis: "z" });
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 4;
        const [dx, dy] = [Math.cos(a) * 0.75, Math.sin(a) * 0.75];
        wheel.tube(
          DARK,
          [
            [6 - dx, 2.6 - dy, 5.72],
            [6 + dx, 2.6 + dy, 5.72],
          ],
          0.07,
        );
      }
    },
    { period: 6 },
  );
  for (let i = 0; i < 8; i++)
    kit.sphere(DARK, [6 + Math.cos(i * 0.785) * 1.32, 2.6 + Math.sin(i * 0.785) * 1.32, 5.48], 0.1);
  for (const u of [2.7, 9.3]) window(kit, front(5.2), u, 2, 1, 1.5, true);
  window(kit, right(10.8), 3, 2, 1.2, 1.4, true);
  // Coils on the roof's corners.
  for (const x of [2.2, 9.8]) {
    kit.cylinder(paint.wood, [x, 6, 3], 0.35, 2);
    for (let y = 5.3; y < 6.9; y += 0.35) kit.torus(DARK, [x, y, 3], 0.5, 0.09);
    kit.sphere(paint.deep(light!), [x, 7.45, 3], 0.55, { surface: "glow" });
  }
  // The bolt.
  const bolt: [number, number][] = [
    [5.3, 5],
    [5.9, 9.4],
    [3.8, 9.4],
    [6.2, 17.8],
    [8.9, 17.8],
    [6.9, 12],
    [8.9, 12],
  ];
  kit.slab(paint.deep(light!), bolt, 2.5, 3.5);
  const face = front(3.5);
  stroke(kit, face, [
    [5.6, 6.4],
    [6.5, 10],
    [4.6, 10],
    [6.6, 17.2],
  ]);
  for (let v = 12.6; v < 17.4; v += 0.45)
    stroke(kit, face, [
      [6.3 + (v - 12) * 0.34, v],
      [6.75 + (v - 12) * 0.34, v + 0.3],
    ]);
  kit.animate(
    "blink",
    [6, 9, 3],
    (spark) => {
      spark.line([
        [2.2, 7.5, 3],
        [3.4, 8.6, 3],
        [3.1, 9, 3],
        [4.6, 10, 3],
      ]);
      spark.line([
        [9.8, 7.5, 3],
        [8.9, 9, 3],
        [9.5, 9.3, 3],
        [8.2, 11, 3],
      ]);
    },
    { period: 1.5 },
  );
};

/** A coopered pail: staves, iron hoops, a wire handle and an open mouth. */
export const bucket: Model = (kit, { body, accent, light }, theme) => {
  const paint = paints(theme);
  plinth(kit, paint, 0, 0, 10, 10);
  const c = 5;
  const radius = (y: number) => 2.9 + ((y - 0.9) / 7.6) * 1.4;
  kit.lathe(
    paint.wash(body!),
    [c, 0, c],
    [
      [0, 0.9],
      [radius(0.9), 0.9],
      [radius(8.5), 8.5],
      [radius(8.5) - 0.35, 8.5],
      [3.55, 6.8],
    ],
    { sides: 20 },
  );
  // What is stored, heaped just below the rim.
  kit.cylinder(paint.deep(accent!), [c, 7, c], 3.6, 0.2);
  kit.animate(
    "bob",
    [c, 7.4, c],
    (heap) => {
      [
        [3.6, 4, 0.9],
        [6.2, 4.6, 1.1],
        [4.9, 6.4, 0.9],
        [5, 3.4, 0.7],
      ].forEach(([x, z, size], i) => {
        heap.box(
          i % 2 ? paint.paper : paint.deep(light!),
          [x! - size! / 2, 7, z! - size! / 2],
          [x! + size! / 2, 7.4 + size! * 0.7, z! + size! / 2],
        );
      });
    },
    { period: 4 },
  );
  // Stave joints.
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const at = (y: number): Point => [c + Math.sin(a) * (radius(y) + 0.06), y, c + Math.cos(a) * (radius(y) + 0.06)];
    kit.line([at(1), at(8.4)]);
    if (i % 3 === 0) kit.line([at(3 + (i % 4)), [at(4 + (i % 4))[0] + 0.15, 4 + (i % 4), at(4 + (i % 4))[2]]]);
  }
  for (const y of [1.6, 4.3, 7.6]) {
    kit.lathe(
      paint.deep(accent!),
      [c, 0, c],
      [
        [radius(y) + 0.02, y],
        [radius(y) + 0.22, y],
        [radius(y + 0.5) + 0.22, y + 0.5],
        [radius(y + 0.5) + 0.02, y + 0.5],
      ],
      { sides: 40 },
    );
    for (const a of [-0.3, 0.45, 1.2])
      kit.sphere(DARK, [c + Math.sin(a) * (radius(y) + 0.3), y + 0.25, c + Math.cos(a) * (radius(y) + 0.3)], 0.13);
  }
  for (const x of [c - 4.4, c + 4.4]) kit.box(paint.stone, [x - 0.3, 7.7, c - 0.5], [x + 0.3, 9, c + 0.5]);
  kit.tube(
    DARK,
    [
      [0.55, 8.6, c],
      [0.9, 11, c],
      [3, 12.7, c],
      [7, 12.7, c],
      [9.1, 11, c],
      [9.45, 8.6, c],
    ],
    0.16,
  );
  kit.cylinder(paint.wood, [c, 12.72, c], 0.45, 2.4, { axis: "x" });
  // A label hung on the front.
  panel(kit, paint.paper, front(c + radius(5.5)), 3.8, 5, 6.2, 6.6, 0.25);
  const tag = front(c + radius(5.5) + 0.25);
  for (const v of [5.45, 5.85, 6.2])
    stroke(kit, tag, [
      [4.1, v],
      [v > 6 ? 5.2 : 5.9, v],
    ]);
};

/** Messages in a line: three loaded wagons on a track. */
export const queue: Model = (kit, { body, accent, light }, theme) => {
  const paint = paints(theme);
  plinth(kit, paint, 0, 0, 14, 5, 0.6);
  for (let x = 0.4; x < 13.5; x += 1.3) {
    kit.box(paint.wood, [x, 0.6, 0.4], [x + 0.55, 0.85, 4.6]);
    stroke(kit, top(0.85), [
      [x + 0.25, 0.6],
      [x + 0.3, 1.8],
    ]);
  }
  for (const z of [1.1, 3.7]) kit.box(paint.deep(accent!), [0.1, 0.85, z], [13.9, 1.05, z + 0.2]);
  [0.5, 5.2, 9.9].forEach((x, i) => {
    kit.box(paint.wash(body!), [x, 1.6, 0.7], [x + 3.6, 3.5, 4.3]);
    kit.box(paint.deep(accent!), [x - 0.1, 3.3, 0.6], [x + 3.7, 3.6, 4.4]);
    planks(kit, front(4.3), x + 0.15, 1.7, x + 3.45, 3.25, 0.66);
    planks(kit, right(x + 3.6), 0.85, 1.7, 4.15, 3.25, 0.66);
    for (const wx of [x + 0.7, x + 2.9]) {
      for (const z of [0.8, 4.2]) {
        kit.cylinder(paint.stone, [wx, 1.6, z], 0.6, 0.35, { axis: "z", sides: 14 });
        kit.cylinder(DARK, [wx, 1.6, z], 0.18, 0.55, { axis: "z", sides: 8 });
      }
    }
    if (i)
      kit.tube(
        DARK,
        [
          [x - 1.1, 2, 2.5],
          [x, 2, 2.5],
        ],
        0.12,
      );
    kit.animate(
      "bob",
      [x + 1.8, 4.1, 2.3],
      (message) => {
        // The message: an envelope standing in the wagon.
        message.box(paint.paper, [x + 0.6, 3.4, 2], [x + 3, 4.8, 2.6]);
        const letter = front(2.6);
        frame(message, letter, x + 0.75, 3.75, x + 2.85, 4.65);
        stroke(message, letter, [
          [x + 0.75, 4.65],
          [x + 1.8, 4.05],
          [x + 2.85, 4.65],
        ]);
        message.sphere(paint.deep(light!), [x + 1.8, 4.1, 2.68], 0.2, { surface: "glow" });
      },
      { period: 1.5 + i * 0.35 },
    );
    stipple(kit, top(3.6), x + 0.2, 0.8, x + 3.4, 1.9, 5);
  });
};
