/** User, client, laptop and phone. */
import type { Point } from "../../kit.ts";
import type { Model } from "../../style.ts";
import {
  bricks,
  circle,
  DARK,
  frame,
  front,
  paints,
  panel,
  planks,
  plinth,
  right,
  stipple,
  stroke,
  top,
  walls,
  window,
} from "./draw.ts";

/** A person, head and shoulders, hooded in a travelling cloak. */
export const user: Model = (kit, { body, accent, light }, theme) => {
  const paint = paints(theme);
  plinth(kit, paint, 0, 0, 10, 6, 1);
  for (const [face, from, to] of walls([0, 0, 0], [10, 1, 6])) bricks(kit, face, from, 0, to, 1, 0.25);
  const cloak = paint.wash(accent!);
  kit.slab(
    cloak,
    [
      [0.8, 1],
      [9.2, 1],
      [8.8, 4],
      [7.3, 5.6],
      [6, 6],
      [4, 6],
      [2.7, 5.6],
      [1.2, 4],
    ],
    1.5,
    4.5,
  );
  const face = front(4.5);
  // Folds, a collar and a clasp.
  for (const [a, b] of [
    [1.9, 2.5],
    [2.9, 3.3],
    [7.2, 6.8],
    [8.2, 7.6],
  ] as const)
    stroke(kit, face, [
      [a, 1.1],
      [(a + b) / 2 + 0.1, 2.8],
      [b, 4.4],
    ]);
  stroke(kit, face, [
    [3.2, 5.8],
    [5, 3.8],
    [6.8, 5.8],
  ]);
  stroke(kit, face, [
    [3.7, 5.8],
    [5, 4.4],
    [6.3, 5.8],
  ]);
  stroke(kit, face, [
    [5, 1],
    [5, 3.6],
  ]);
  for (const v of [1.7, 2.5, 3.3]) kit.sphere(DARK, [5.35, v, 4.56], 0.14);
  kit.animate(
    "blink",
    [5, 3.75, 4.6],
    (clasp) => clasp.sphere(paint.deep(light!), [5, 3.75, 4.6], 0.45, { surface: "glow" }),
    { period: 2.5 },
  );
  for (const u of [1.5, 8.5]) stipple(kit, face, u - 0.6, 1.2, u + 0.6, 3.5, 7);
  // Neck and head.
  const skin = paint.wash(body!);
  kit.cylinder(skin, [5, 6.3, 3], 0.9, 0.9);
  kit.sphere(skin, [5, 9, 3], 2.5, { scale: [1, 1.1, 0.95], detail: 4 });
  // Hair, then the features.
  const hair = paint.hair;
  kit.sphere(hair, [5, 9.9, 2.6], 2.65, { scale: [1.03, 0.85, 1], detail: 4 });
  for (const x of [2.7, 7.3]) kit.sphere(hair, [x, 8.9, 2.4], 0.95, { detail: 3 });
  for (let i = 0; i < 7; i++) {
    const x = 3.2 + i * 0.6;
    kit.line([
      [x, 11.9 - Math.abs(i - 3) * 0.2, 3.9],
      [x - 0.35, 11 - Math.abs(i - 3) * 0.15, 5.05],
    ]);
  }
  for (const x of [4.1, 5.9]) {
    kit.sphere(DARK, [x, 9, 5.4], 0.24);
    kit.line([
      [x - 0.4, 9.55, 5.45],
      [x, 9.72, 5.5],
      [x + 0.4, 9.55, 5.45],
    ]);
  }
  kit.line([
    [5.05, 9, 5.45],
    [5.3, 8.25, 5.6],
    [5, 8.15, 5.55],
  ]);
  kit.line([
    [4.45, 7.6, 5.3],
    [5, 7.4, 5.35],
    [5.55, 7.6, 5.3],
  ]);
  for (const x of [2.55, 7.45]) kit.torus(skin, [x, 8.6, 3.2], 0.35, 0.16, { axis: "x" });
};

/** A desk machine: a deep old monitor on its stand, with a keyboard. */
export const client: Model = (kit, { body, accent, light }, theme) => {
  const paint = paints(theme);
  const shell = paint.wash(body!);
  plinth(kit, paint, 0, 0, 10, 8, 0.7);
  kit.box(paint.wood, [3, 0.7, 1.2], [7, 1.3, 4]);
  kit.box(paint.stone, [4.1, 1.3, 2], [5.9, 2.7, 3.2]);
  kit.box(shell, [0.5, 2.7, 2], [9.5, 9.6, 4.2]);
  kit.hull(shell, [
    [1.3, 3.4, 2],
    [8.7, 3.4, 2],
    [1.3, 9, 2],
    [8.7, 9, 2],
    [2.4, 4, 0.4],
    [7.6, 4, 0.4],
    [2.4, 8, 0.4],
    [7.6, 8, 0.4],
  ]);
  for (let y = 5; y < 8; y += 0.5)
    kit.line([
      [9.1 - 0.0, y, 2.3],
      [9.57, y, 2.4],
      [9.57, y, 3.6],
    ]);
  // The screen: a window of code.
  const face = front(4.2);
  panel(kit, paint.deep(accent!), face, 1, 3.7, 9, 9.1, 0.2);
  panel(kit, paint.paper, front(4.4), 1.5, 4.15, 8.5, 8.65, 0.08);
  const screen = front(4.48);
  stroke(kit, screen, [
    [1.5, 7.9],
    [8.5, 7.9],
  ]);
  for (const u of [1.9, 2.35, 2.8]) frame(kit, screen, u, 8.15, u + 0.2, 8.38);
  [
    [2, 4.6],
    [2.7, 6.4],
    [2.7, 5.2],
    [2, 3.4],
    [2.7, 7],
  ].forEach(([from, to], i) =>
    stroke(kit, screen, [
      [from!, 7.35 - i * 0.65],
      [to!, 7.35 - i * 0.65],
    ]),
  );
  kit.animate(
    "blink",
    [8.6, 3.2, 4.3],
    (lamp) => lamp.sphere(paint.deep(light!), [8.6, 3.2, 4.3], 0.25, { surface: "glow" }),
    { period: 3 },
  );
  kit.animate("blink", [5.4, 4.6, 4.5], (cursor) => cursor.box(DARK, [5, 4.45, 4.45], [5.4, 5, 4.55]), { period: 1.5 });
  for (let u = 1.2; u < 3.5; u += 0.4)
    stroke(kit, face, [
      [u, 2.95],
      [u, 3.45],
    ]);
  // The keyboard, and its lead.
  kit.box(shell, [0.8, 0.7, 5.2], [8, 1.35, 7.6]);
  for (let row = 0; row < 3; row++) {
    for (let k = 0; k < 9; k++) {
      const x = 1.1 + k * 0.75 + row * 0.1;
      kit.box(paint.paper, [x, 1.35, 5.45 + row * 0.68], [x + 0.55, 1.6, 5.95 + row * 0.68]);
    }
  }
  kit.sphere(shell, [9, 0.95, 6.5], 0.6, { scale: [0.8, 0.55, 1.2] });
  kit.tube(
    DARK,
    [
      [9, 1, 5.8],
      [8.6, 0.85, 4.8],
      [7, 0.85, 4],
    ],
    0.07,
  );
};

/** An open laptop. */
export const laptop: Model = (kit, { body, accent, light }, theme) => {
  const paint = paints(theme);
  const shell = paint.wash(body!);
  plinth(kit, paint, 0, 0, 10, 8, 0.5);
  kit.box(shell, [0.4, 0.5, 1], [9.6, 1.3, 7.8]);
  panel(kit, paint.deep(accent!), top(1.3), 1, 1.8, 9, 4.9, 0.05);
  for (let row = 0; row < 4; row++) {
    for (let k = 0; k < 11; k++) {
      const x = 1.15 + k * 0.7 + (row % 2) * 0.12;
      if (row === 3 && k > 2 && k < 8) continue;
      kit.box(paint.paper, [x, 1.35, 1.95 + row * 0.72], [x + 0.52, 1.52, 2.48 + row * 0.72]);
    }
  }
  kit.box(paint.paper, [3.25, 1.35, 4.11], [6.75, 1.52, 4.64]);
  frame(kit, top(1.3), 3.5, 5.4, 6.5, 7.2);
  stroke(kit, front(7.8), [
    [4, 1.1],
    [6, 1.1],
  ]);
  for (const u of [2, 2.6, 3.2]) frame(kit, right(9.6), u, 0.75, u + 0.35, 1.05);
  // The lid, leaning back.
  kit.slab(
    shell,
    [
      [1, 1.3],
      [1.5, 1.3],
      [0.7, 7.8],
      [0.2, 7.8],
    ],
    0.4,
    9.6,
    { axis: "x" },
  );
  for (const x of [2, 7]) kit.cylinder(DARK, [x + 0.5, 1.4, 1.35], 0.25, 1, { axis: "x" });
  const lid = (u: number, v: number, out = 0.07): Point => [u, v, 1.5 - (v - 1.3) * 0.1231 + out];
  const quad = (colour: string, u0: number, v0: number, u1: number, v1: number, out: number) =>
    kit.hull(colour, [
      lid(u0, v0, 0),
      lid(u1, v0, 0),
      lid(u1, v1, 0),
      lid(u0, v1, 0),
      lid(u0, v0, out),
      lid(u1, v0, out),
      lid(u1, v1, out),
      lid(u0, v1, out),
    ]);
  quad(paint.deep(accent!), 0.8, 1.9, 9.2, 7.4, 0.08);
  quad(paint.paper, 1.3, 2.3, 8.7, 7, 0.14);
  const screen = (points: [number, number][]) => kit.line(points.map(([u, v]) => lid(u, v, 0.22)));
  screen([
    [1.3, 6.2],
    [8.7, 6.2],
  ]);
  screen([
    [3.4, 2.3],
    [3.4, 6.2],
  ]);
  for (let v = 5.6; v > 2.7; v -= 0.6)
    screen([
      [1.7, v],
      [2.9, v],
    ]);
  // A chart.
  screen([
    [4, 2.9],
    [4, 5.6],
  ]);
  screen([
    [4, 2.9],
    [8.2, 2.9],
  ]);
  screen([
    [4.2, 3.3],
    [5.2, 4.4],
    [6, 3.9],
    [7, 5.2],
    [8.1, 4.8],
  ]);
  kit.animate(
    "throb",
    lid(7, 5.2, 0.2),
    (point) => point.sphere(paint.deep(light!), lid(7, 5.2, 0.2), 0.3, { surface: "glow" }),
    { period: 2 },
  );
  kit.animate("blink", lid(2.5, 2.7, 0.2), (cursor) => cursor.line([lid(1.7, 2.6, 0.22), lid(2.7, 2.6, 0.22)]), {
    period: 1.5,
  });
};

/** A handset standing upright, its screen full of little tiles. */
export const phone: Model = (kit, { body, accent, light }, theme) => {
  const paint = paints(theme);
  plinth(kit, paint, 0, 0, 6, 2, 0.7);
  const outline: [number, number][] = [
    [1.1, 0.7],
    [4.9, 0.7],
    [5.5, 1.3],
    [5.5, 10.4],
    [4.9, 11],
    [1.1, 11],
    [0.5, 10.4],
    [0.5, 1.3],
  ];
  kit.slab(paint.wash(body!), outline, 0.4, 1.4);
  const face = front(1.4);
  panel(kit, paint.paper, face, 0.95, 2, 5.05, 9.8, 0.1);
  const screen = front(1.5);
  stroke(kit, screen, [
    [0.95, 9.1],
    [5.05, 9.1],
  ]);
  stroke(kit, screen, [
    [1.3, 9.45],
    [2, 9.45],
  ]);
  frame(kit, screen, 4.2, 9.3, 4.7, 9.6);
  for (let row = 0; row < 4; row++) {
    for (let k = 0; k < 3; k++) {
      const [u, v] = [1.25 + k * 1.27, 7.7 - row * 1.25];
      const tile = (part: Parameters<Model>[0]) =>
        panel(part, (row + k) % 3 ? paint.wood : paint.deep(accent!), screen, u, v, u + 0.95, v + 0.95, 0.07);
      if (row === 1 && k === 2) kit.animate("throb", [u + 0.47, v + 0.47, 1.5], tile, { period: 1.8 });
      else tile(kit);
    }
  }
  stroke(kit, screen, [
    [1.2, 3.3],
    [4.8, 3.3],
  ]);
  kit.line(circle(3, 0, 0, 0.45).map(([x, , z]): Point => [x, 1.4 + z, 1.47]));
  panel(kit, DARK, face, 2.3, 10.25, 3.7, 10.45, 0.05);
  kit.animate(
    "blink",
    [1.5, 10.35, 1.5],
    (lamp) => lamp.sphere(paint.deep(light!), [1.5, 10.35, 1.5], 0.24, { surface: "glow" }),
    { period: 2 },
  );
  for (const v of [7.2, 8.4]) panel(kit, DARK, right(5.5), 0.7, v, 1.1, v + 0.8, 0.15);
  stipple(kit, right(5.5), 0.5, 1.5, 1.3, 6, 10);
};
