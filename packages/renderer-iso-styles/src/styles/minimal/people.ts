/** User, client, laptop and phone. */
import type { Point } from "../../kit.ts";
import type { Model } from "../../style.ts";
import {
  back,
  DARK,
  type Face,
  front,
  lot,
  LOT,
  patch,
  PALE,
  right,
  SKIN,
  STONE,
  stroke,
  top,
  WHITE,
  windows,
} from "./parts.ts";

/** A person in a suit jacket, standing on a round dais, parcel under one arm. */
export const user: Model = (kit, { accent, light }, _theme, { width, depth }) => {
  lot(kit, width, depth);
  const [cx, cz] = [width / 2, depth / 2];
  kit.cylinder(PALE, [cx, LOT + 0.2, cz], 2.8, 0.4, { sides: 32 });
  const y = LOT + 0.4;
  for (const x of [cx - 1.25, cx + 0.25]) {
    kit.box(DARK, [x, y, cz - 0.5], [x + 1, y + 3.6, cz + 0.5]);
    kit.box(DARK, [x - 0.05, y, cz - 0.5], [x + 1.05, y + 0.45, cz + 1.1], { bevel: 0.2 });
  }
  const [hips, neck] = [y + 3.4, y + 8];
  kit.slab(
    accent!,
    [
      [cx - 1.6, hips],
      [cx + 1.6, hips],
      [cx + 2.1, neck - 0.9],
      [cx + 1.3, neck],
      [cx - 1.3, neck],
      [cx - 2.1, neck - 0.9],
    ],
    cz - 1,
    cz + 1,
  );
  const face = front(cz + 1);
  kit.slab(
    WHITE,
    [
      [cx - 0.85, neck],
      [cx + 0.85, neck],
      [cx, neck - 2.1],
    ],
    cz + 1,
    cz + 1.08,
  );
  kit.slab(
    light!,
    [
      [cx - 0.22, neck - 0.2],
      [cx + 0.22, neck - 0.2],
      [cx + 0.38, neck - 2.4],
      [cx, neck - 2.9],
      [cx - 0.38, neck - 2.4],
    ],
    cz + 1.08,
    cz + 1.16,
  );
  kit.animate(
    "throb",
    [cx + 1.07, neck - 1.95, cz + 1],
    (badge) => patch(badge, light!, face, cx + 0.7, neck - 2.3, cx + 1.45, neck - 1.6, 0.12, true),
    { period: 2 },
  );
  stroke(kit, face, [
    [cx, hips],
    [cx, neck - 2.9],
  ]);
  // Arms and hands.
  for (const side of [-1, 1]) {
    const x = cx + side * 2.35;
    kit.box(accent!, [x - 0.45, hips + 0.7, cz - 0.55], [x + 0.45, neck - 0.6, cz + 0.55], { bevel: 0.35 });
    kit.sphere(SKIN, [x, hips + 0.4, cz], 0.42);
  }
  kit.box(light!, [cx + 1.9, hips - 1.3, cz - 0.7], [cx + 3.3, hips + 0.1, cz + 0.7]);
  kit.box(WHITE, [cx + 2.45, hips + 0.1, cz - 0.7], [cx + 2.75, hips + 0.13, cz + 0.7], { edges: false });
  // Head and hair.
  const head = neck + 1.9;
  kit.cylinder(SKIN, [cx, neck + 0.3, cz], 0.55, 0.6);
  kit.sphere(SKIN, [cx, head, cz], 1.65, { detail: 5, edges: false });
  kit.sphere(DARK, [cx, head + 0.6, cz - 0.25], 1.75, { scale: [1.04, 0.75, 1], detail: 5, edges: false });
  for (const dx of [-0.6, 0.6]) kit.sphere(DARK, [cx + dx, head - 0.1, cz + 1.58], 0.18);
  kit.line([
    [cx - 0.4, head - 0.75, cz + 1.52],
    [cx, head - 0.9, cz + 1.55],
    [cx + 0.4, head - 0.75, cz + 1.52],
  ]);
};

/** Little panes of an application on a screen: a title bar, a menu, a chart and lines. */
const app = (
  kit: Parameters<Model>[0],
  screen: Face,
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  accent: string,
  light: string,
) => {
  const [w, h] = [u1 - u0, v1 - v0];
  const rect = (colour: string, a: number, b: number, c: number, d: number, out: number) =>
    patch(kit, colour, screen, u0 + a * w, v0 + b * h, u0 + c * w, v0 + d * h, out);
  rect(WHITE, 0, 0, 1, 1, 0.06);
  rect(accent, 0, 0.86, 1, 1, 0.09);
  for (const a of [0.04, 0.1, 0.16]) rect(light, a, 0.9, a + 0.035, 0.96, 0.12);
  rect(PALE, 0, 0, 0.24, 0.86, 0.09);
  for (let i = 0; i < 5; i++) rect(accent, 0.05, 0.7 - i * 0.14, 0.19, 0.75 - i * 0.14, 0.12);
  [0.2, 0.36, 0.28].forEach((tall, i) => {
    rect(accent, 0.31 + i * 0.09, 0.1, 0.37 + i * 0.09, 0.1 + tall, 0.09);
  });
  for (let i = 0; i < 4; i++) rect(PALE, 0.7, 0.14 + i * 0.12, i % 2 ? 0.88 : 0.94, 0.2 + i * 0.12, 0.09);
  // The newest bar, still coming in.
  kit.animate(
    "blink",
    [u0, v0, 0],
    (part) => patch(part, light, screen, u0 + 0.58 * w, v0 + 0.1 * h, u0 + 0.64 * w, v0 + 0.6 * h, 0.09),
    { period: 1.8 },
  );
  rect(light, 0.31, 0.68, 0.94, 0.78, 0.09);
};

/** A desktop computer: a broad screen on its stand, a keyboard and mouse. */
export const client: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  lot(kit, width, depth);
  kit.box(body!, [3.2, LOT, 1.4], [6.8, LOT + 0.35, 3.8]);
  kit.box(body!, [4.4, LOT + 0.35, 1.9], [5.6, 3.6, 2.4]);
  const [y0, z1] = [3, 3.2];
  kit.box(body!, [0.5, y0, 2.4], [width - 0.5, height, z1], { bevel: 0.2 });
  patch(kit, DARK, front(z1), 0.8, y0 + 0.7, width - 0.8, height - 0.3, 0.08, true);
  app(kit, front(z1 + 0.06), 1.1, y0 + 0.95, width - 1.1, height - 0.55, accent!, light!);
  kit.animate(
    "blink",
    [width / 2, y0 + 0.35, z1],
    (lamp) => lamp.sphere(light!, [width / 2, y0 + 0.35, z1], 0.22, { surface: "glow" }),
    { period: 3 },
  );
  windows(kit, back(2.4), 2, y0 + 1.5, 8, height - 1.5, { glass: PALE, lit: 0 });
  kit.box(accent!, [0.8, LOT, 5], [7.4, LOT + 0.35, 7.2]);
  for (let row = 0; row < 3; row++) {
    for (let k = 0; k < 10; k++) {
      const x = 1.05 + k * 0.6 + row * 0.12;
      patch(
        kit,
        k === 9 && row === 1 ? light! : WHITE,
        top(LOT + 0.35),
        x,
        5.25 + row * 0.6,
        x + 0.45,
        5.7 + row * 0.6,
        0.12,
      );
    }
  }
  kit.sphere(body!, [8.7, LOT + 0.2, 6], 0.65, { scale: [0.85, 0.6, 1.25], detail: 3, edges: false });
  kit.line([
    [8.7, LOT + 0.6, 5.3],
    [8.7, LOT + 0.6, 6],
  ]);
  stroke(
    kit,
    top(LOT),
    [
      [8.7, 5.2],
      [8.7, 4.3],
      [6.4, 3.8],
    ],
    0.05,
  );
};

export const laptop: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  lot(kit, width, depth);
  const deck = LOT + 0.6;
  kit.box(body!, [0.5, LOT, 1.6], [width - 0.5, deck, depth - 0.5], { bevel: 0.15 });
  patch(kit, DARK, top(deck), 1.1, 2.3, width - 1.1, 5.2, 0.04);
  for (let row = 0; row < 4; row++) {
    for (let k = 0; k < 11; k++) {
      const x = 1.25 + k * 0.69;
      if (row === 3 && k > 2 && k < 8) continue;
      patch(kit, WHITE, top(deck), x, 2.45 + row * 0.68, x + 0.5, 2.95 + row * 0.68, 0.09);
    }
  }
  patch(kit, WHITE, top(deck), 3.3, 4.49, 6.7, 4.99, 0.09);
  patch(kit, PALE, top(deck), 3.5, 5.6, 6.5, 7.1, 0.06, true);
  patch(kit, light!, front(depth - 0.5), 4, deck - 0.3, 6, deck - 0.12);
  // The lid, leaning back.
  const lean = (y: number) => 1.9 - ((y - deck) / (height - deck)) * 1.2;
  kit.hull(
    body!,
    [0.5, width - 0.5].flatMap((x): Point[] => [
      [x, deck, lean(deck)],
      [x, height, lean(height)],
      [x, deck, lean(deck) - 0.45],
      [x, height, lean(height) - 0.45],
    ]),
  );
  const screen = (u: number, v: number, out: number): Point => [u, v, lean(v) + out];
  const quad = (colour: string, u0: number, v0: number, u1: number, v1: number, out: number) =>
    kit.hull(
      colour,
      [0, out].flatMap((o): Point[] => [screen(u0, v0, o), screen(u1, v0, o), screen(u1, v1, o), screen(u0, v1, o)]),
      { edges: false },
    );
  quad(DARK, 0.85, deck + 0.35, width - 0.85, height - 0.3, 0.05);
  const [u0, v0, w, h] = [1.15, deck + 0.65, width - 2.3, height - deck - 1.25];
  const rect = (colour: string, a: number, b: number, c: number, d: number, out: number) =>
    quad(colour, u0 + a * w, v0 + b * h, u0 + c * w, v0 + d * h, out);
  rect(WHITE, 0, 0, 1, 1, 0.08);
  rect(accent!, 0, 0.84, 1, 1, 0.11);
  rect(PALE, 0, 0, 0.24, 0.84, 0.11);
  for (let i = 0; i < 4; i++) rect(accent!, 0.05, 0.64 - i * 0.17, 0.19, 0.7 - i * 0.17, 0.14);
  [0.22, 0.4, 0.3].forEach((tall, i) => {
    rect(accent!, 0.3 + i * 0.1, 0.08, 0.37 + i * 0.1, 0.08 + tall, 0.11);
  });
  kit.animate(
    "blink",
    [width / 2, deck, 1],
    (part) =>
      part.hull(
        light!,
        [0, 0.11].flatMap((o): Point[] => [
          screen(u0 + 0.6 * w, v0 + 0.08 * h, o),
          screen(u0 + 0.67 * w, v0 + 0.08 * h, o),
          screen(u0 + 0.67 * w, v0 + 0.63 * h, o),
          screen(u0 + 0.6 * w, v0 + 0.63 * h, o),
        ]),
        { edges: false },
      ),
    { period: 1.8 },
  );
  rect(light!, 0.3, 0.68, 0.93, 0.77, 0.11);
  for (let i = 0; i < 4; i++) rect(PALE, 0.72, 0.12 + i * 0.13, i % 2 ? 0.88 : 0.94, 0.19 + i * 0.13, 0.11);
  kit.cylinder(
    light!,
    [width / 2, deck + (height - deck) * 0.55, lean(deck + (height - deck) * 0.55) - 0.5],
    0.8,
    0.12,
    { axis: "z" },
  );
};

/** A handset standing in its dock, its screen full of little tiles. */
export const phone: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  lot(kit, width, depth);
  const [z0, z1] = [0.55, 1.45];
  const [x0, x1, y0] = [0.6, width - 0.6, 0.9];
  kit.box(accent!, [0.3, LOT, 0.25], [width - 0.3, 1.2, depth - 0.25]);
  const outline: [number, number][] = [
    [x0 + 0.6, y0],
    [x1 - 0.6, y0],
    [x1, y0 + 0.6],
    [x1, height - 0.6],
    [x1 - 0.6, height],
    [x0 + 0.6, height],
    [x0, height - 0.6],
    [x0, y0 + 0.6],
  ];
  kit.slab(body!, outline, z0, z1);
  const face = front(z1);
  patch(kit, DARK, face, x0 + 0.3, 1.9, x1 - 0.3, height - 0.9, 0.06, true);
  patch(kit, WHITE, face, x0 + 0.45, 2.05, x1 - 0.45, height - 1.05, 0.09);
  patch(kit, accent!, face, x0 + 0.45, height - 2.2, x1 - 0.45, height - 1.05, 0.12);
  patch(kit, WHITE, face, x0 + 0.75, height - 1.75, x0 + 2.4, height - 1.5, 0.15);
  for (let row = 0; row < 4; row++) {
    for (let k = 0; k < 3; k++) {
      const [u, v] = [x0 + 0.72 + k * 1.2, height - 3.55 - row * 1.3];
      patch(
        kit,
        (row * 3 + k) % 4 === 1 ? light! : (row + k) % 3 ? PALE : accent!,
        face,
        u,
        v,
        u + 0.9,
        v + 0.95,
        0.13,
      );
    }
  }
  patch(kit, DARK, face, width / 2 - 0.7, height - 0.55, width / 2 + 0.7, height - 0.35);
  patch(kit, light!, face, width / 2 - 0.6, 1.4, width / 2 + 0.6, 1.65);
  for (const v of [7.2, 8.6]) patch(kit, STONE, right(x1), z0 + 0.25, v, z0 + 0.65, v + 1, 0.12, true);
  // Signal.
  kit.animate(
    "blink",
    [x1 - 1, height - 1.6, z1],
    (bars) => {
      for (let i = 0; i < 3; i++)
        patch(
          bars,
          light!,
          face,
          x1 - 1.45 + i * 0.3,
          height - 1.8,
          x1 - 1.3 + i * 0.3,
          height - 1.55 + i * 0.18,
          0.15,
        );
    },
    { period: 2 },
  );
  // A notification over one of the tiles.
  kit.animate(
    "throb",
    [x1 - 0.7, height - 3, z1],
    (badge) => badge.sphere("#e0705f", [x1 - 0.7, height - 3, z1 + 0.15], 0.38, { surface: "glow" }),
    { period: 1.8 },
  );
};
