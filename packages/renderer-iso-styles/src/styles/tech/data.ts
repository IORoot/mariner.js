/** Database, cache, bucket and queue. */
import { ExtrudeGeometry, Shape, Vector2 } from "three";
import { mix } from "../../mix.ts";
import type { Model } from "../../style.ts";
import { screen } from "./compute.ts";
import {
  CYAN,
  glass,
  INK,
  lamps,
  MAGENTA,
  onFront,
  onTop,
  pins,
  puck,
  RECESS,
  slab,
  SHELL,
  tray,
  upright,
  violet,
  WHITE,
} from "./parts.ts";

/** A stack of platters with light between them, a glass disc on top. */
export const database: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [cx, cz] = [width / 2, depth / 2];
  const r = width / 2 - 0.5;
  puck(kit, body!, [cx, 0, cz], width / 2 - 0.05, 0.6);
  const each = (height - 1) / 3;
  for (let i = 0; i < 3; i++) {
    const y = 0.6 + i * each;
    puck(kit, mix(violet(light!), light!, i / 2), [cx, y, cz], r - 0.35, 0.45, { surface: "glow" });
    puck(kit, body!, [cx, y + 0.4, cz], r, each - 0.4, { b: 0.45 });
    onFront(kit, [cx, y + 0.4 + (each - 0.4) / 2, cz + r], (draw) => {
      draw.tile(screen(accent!), -0.85, -0.32, 0.85, 0.32, 0.3, 0, "solid");
      draw.rect(i === 1 ? MAGENTA : light!, -0.05, -0.07, 0.55, 0.07, 1);
    });
  }
  for (const odd of [0, 1]) {
    kit.animate(
      "blink",
      [cx, 1, cz + r],
      (lamps) => {
        for (let i = odd; i < 3; i += 2) {
          onFront(lamps, [cx, 0.6 + i * each + 0.4 + (each - 0.4) / 2, cz + r], (draw) =>
            draw.dot(i === 2 ? CYAN : light!, -0.45, 0, 0.16, 2),
          );
        }
      },
      { period: odd ? 2.8 : 1.9 },
    );
  }
  const top = height - 0.4;
  puck(kit, violet(light!), [cx, top, cz], r - 0.55, 0.4, { b: 0.2, fade: { colour: light!, along: [1, 0, -1] } });
  onTop(kit, [cx, height, cz], (draw) => {
    draw.ring(WHITE, 0, 0, 1.35, 1.55, 0);
    draw.dot(WHITE, 0, 0, 0.3, 0);
  });
  kit.animate(
    "spin",
    [cx, height, cz],
    (ring) => onTop(ring, [cx, height, cz], (draw) => draw.ring(CYAN, 0, 0, 0.7, 0.9, 1, 0.1, 0.8)),
    { period: 3 },
  );
};

/** A bolt of glass standing in a charger: fast memory. */
export const cache: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const base = tray(kit, body!, width, depth, 1.6);
  onFront(kit, [width / 2, 0.85, depth - 0.6], (draw) => {
    draw.tile(screen(accent!), -3, -0.45, 3, 0.45, 0.4, 0, "solid");
    for (let i = 0; i < 10; i++)
      draw.rect(i < 6 ? mix(violet(light!), CYAN, i / 9) : INK, -2.6 + i * 0.53, -0.2, -2.25 + i * 0.53, 0.2, 1);
  });
  kit.animate(
    "blink",
    [width / 2, 0.85, depth - 0.6],
    (cells) =>
      onFront(cells, [width / 2, 0.85, depth - 0.6], (draw) => {
        for (let i = 6; i < 8; i++) draw.rect(CYAN, -2.6 + i * 0.53, -0.2, -2.25 + i * 0.53, 0.2, 2);
      }),
    { period: 1.5 },
  );
  slab(kit, RECESS, [2.2, base, 1.4], [width - 2.2, base + 0.4, depth - 1.4], { r: 0.5, b: 0.15 });
  const tall = height - base - 0.3;
  // The socket its point stands in.
  const foot = width / 2 - 0.28 * 6.6;
  puck(kit, body!, [foot, base + 0.3, depth / 2], 1.15, 0.9, { b: 0.35 });
  puck(kit, violet(light!), [foot, base + 1.2, depth / 2], 0.8, 0.12, { surface: "glow", b: 0.05 });
  const at = (u: number, v: number) => new Vector2(width / 2 + (u - 0.5) * 6.6, base + 0.2 + v * tall);
  const bolt = new Shape([
    at(0.52, 1),
    at(0.92, 1),
    at(0.62, 0.62),
    at(0.9, 0.62),
    at(0.22, 0),
    at(0.42, 0.45),
    at(0.12, 0.45),
  ]);
  const geometry = new ExtrudeGeometry(bolt, {
    depth: 1.1,
    bevelEnabled: true,
    bevelThickness: 0.35,
    bevelSize: 0.3,
    bevelOffset: -0.3,
    bevelSegments: 3,
  });
  kit.animate(
    "throb",
    [width / 2, base + 0.2 + tall / 2, depth / 2],
    (part) => {
      part.mesh(violet(light!), geometry.translate(0, 0, depth / 2 - 0.55), {
        fade: { colour: light!, along: [0.3, 1, 0] },
      });
      // Light along its front.
      onFront(part, [width / 2, base + 0.2, depth / 2 + 0.9], (draw) => {
        draw.path(
          mix(light!, WHITE, 0.75),
          [
            [0.55, tall * 0.92],
            [-1.4, tall * 0.53],
            [-0.5, tall * 0.53],
          ],
          0.22,
          0,
        );
      });
    },
    { period: 2.5 },
  );
};

/** An open tub of glowing data. */
export const bucket: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [cx, cz] = [width / 2, depth / 2];
  puck(kit, body!, [cx, 0, cz], width / 2 - 0.3, 0.8);
  const [low, high] = [3.2, width / 2 - 0.5];
  const wall = height - 0.8;
  kit.lathe(
    body!,
    [cx, 0.8, cz],
    [
      [0, 0],
      [low - 0.3, 0],
      [low, 0.3],
      [high, wall - 0.35],
      [high - 0.1, wall - 0.05],
      [high - 0.35, wall],
      [high - 0.65, wall - 0.05],
      [high - 0.75, wall - 0.35],
      [high - 1, wall - 2.4],
      [0, wall - 2.4],
    ],
    { sides: 40 },
  );
  // What is in it, and the blocks of it that have just been dropped in.
  puck(kit, violet(light!), [cx, height - 2.4, cz], high - 0.95, 0.5, {
    surface: "glow",
    fade: { colour: light!, along: [1, 0, -1] },
  });
  kit.animate(
    "bob",
    [cx, height - 2, cz],
    (blocks) => {
      glass(blocks, light!, [cx - 2.4, height - 2.1, cz - 1], [cx - 0.4, height - 0.5, cz + 1], { r: 0.4, b: 0.3 });
      slab(blocks, SHELL, [cx + 0.2, height - 2.1, cz - 2], [cx + 1.9, height - 1, cz - 0.3], { r: 0.35, b: 0.25 });
      slab(blocks, mix(light!, WHITE, 0.35), [cx + 0.5, height - 2.1, cz + 0.4], [cx + 2.1, height - 1.2, cz + 2], {
        r: 0.35,
        b: 0.25,
      });
    },
    { period: 4 },
  );
  // A band round it, and its label.
  const at = 0.8 + wall * 0.45;
  const round = low + (high - low) * 0.45;
  puck(kit, violet(light!), [cx, at - 0.2, cz], round + 0.08, 0.4, { b: 0.12, top: round + 0.14 });
  upright(kit, screen(accent!), [cx - 1.5, at - 2.1, cz + round - 0.6], [cx + 1.5, at - 0.6, cz + round + 0.1], {
    r: 0.4,
    b: 0.15,
  });
  onFront(kit, [cx, at - 1.35, cz + round + 0.1], (draw) => {
    draw.rect(CYAN, -1, 0.1, 0.6, 0.3, 0);
    draw.rect(MAGENTA, -1, -0.3, 1, -0.1, 0);
  });
};

/** A bed of messages in line, each one brighter as it nears the way out. */
export const queue: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  slab(kit, body!, [0.3, 0, 0.3], [width - 0.3, 1.3, depth - 0.3], { r: 1.1, b: 0.4 });
  pins(kit, "right", width - 0.3 - 0.45, 1.6, depth - 1.6, 2, 0.4);
  onFront(kit, [width / 2, 0.65, depth - 0.3], (draw) => {
    draw.tile(screen(accent!), -5, -0.4, 5, 0.4, 0.38, 0, "solid");
  });
  kit.animate(
    "slide",
    [0, 0.65, depth - 0.3],
    (arrows) =>
      onFront(arrows, [width / 2, 0.65, depth - 0.3], (draw) => {
        for (let i = 0; i < 6; i++) {
          const u = -4.6 + i * 1.4;
          draw.path(
            mix(violet(light!), CYAN, i / 5),
            [
              [u, 0.22],
              [u + 0.3, 0],
              [u, -0.22],
            ],
            0.14,
            1,
          );
        }
      }),
    { by: [1.4, 0, 0], period: 1.5 },
  );
  slab(kit, RECESS, [1, 1.3, 1], [width - 1, 1.55, depth - 1], { r: 0.3, b: 0.08 });
  // Three messages and room for a fourth, which they move up into over and over.
  const space = (width - 3) / 4;
  kit.animate(
    "slide",
    [0, 0, 0],
    (messages) => {
      for (let i = 0; i < 3; i++) {
        const x = 1.5 + i * space;
        const tall = height - 0.6;
        slab(messages, body!, [x - 0.15, 1.45, 1], [x + space - 0.45, 2, depth - 1], { r: 0.3, b: 0.18 });
        slab(messages, violet(light!), [x + 0.15, 1.9, 1.15], [x + space - 0.75, tall, depth - 1.15], {
          r: 0.4,
          b: 0.35,
          fade: { colour: light!, along: [0, 1, 0] },
        });
        onFront(messages, [x + (space - 0.6) / 2, 2.7, depth - 1.15], (draw) =>
          draw.rect(WHITE, -0.35, -0.08, 0.35, 0.08, 0),
        );
      }
    },
    { by: [space, 0, 0], period: 2.5 },
  );
  lamps(kit, light!, [width - 2.3, 1.05, depth - 0.3], 1);
};
