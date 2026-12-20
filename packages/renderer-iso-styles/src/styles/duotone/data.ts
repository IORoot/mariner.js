/** Database, cache, bucket and queue: a pressure tank, a tower of spheres, a hopper and a loaded conveyor. */
import type { Model } from "../../style.ts";
import { beacon, belt, crate, ladder, plinth, rail, rod, stripes, truss } from "./parts.ts";

export const database: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [x, z] = [width / 2, depth / 2];
  const r = Math.min(width, depth) / 2 - 0.3;
  kit.cylinder(accent!, [x, 0.3, z], r + 0.3, 0.6, { sides: 32 });
  // Three drums, with dark seams, under a dome.
  const each = (height - 3) / 3;
  for (let i = 0; i < 3; i++) {
    const y = 0.6 + i * each;
    kit.cylinder(body!, [x, y + each / 2, z], r, each - 0.35, { sides: 32 });
    kit.cylinder(accent!, [x, y + each - 0.1, z], r - 0.25, 0.4, { sides: 32 });
  }
  const top = 0.6 + 3 * each;
  kit.sphere(body!, [x, top, z], r, { scale: [1, 0.55, 1], detail: 6 });
  // A valve wheel on the dome.
  const valve = top + r * 0.55 + 0.35;
  kit.animate(
    "spin",
    [x, valve, z],
    (wheel) => {
      wheel.cylinder(accent!, [x, valve - 0.2, z], 0.6, 0.5);
      wheel.torus(accent!, [x, valve + 0.1, z], 1.4, 0.2);
      wheel.box(accent!, [x - 1.4, valve, z - 0.15], [x + 1.4, valve + 0.2, z + 0.15]);
      wheel.box(accent!, [x - 0.15, valve, z - 1.4], [x + 0.15, valve + 0.2, z + 1.4]);
    },
    { period: 4 },
  );
  kit.tube(
    accent!,
    [
      [x, top + r * 0.55, z],
      [x, height + 0.4, z],
      [x + r, height, z],
      [x + r, 1.2, z],
    ],
    0.28,
  );
  ladder(kit, accent!, x - 1.6, z + r + 0.1, 0.4, top);
  kit.animate("blink", [0, 0, 0], (lamp) => beacon(lamp, accent!, light!, [x + 1.2, 0.6, z + r - 0.4], 0.35));
};

/** Four spheres held high on a braced tower: what is kept close to hand. */
export const cache: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  plinth(kit, accent!, 0.2, 0.2, width - 0.2, depth - 0.2, 0.4);
  const deck = height - 4;
  truss(kit, body!, 1.3, 1.1, width - 1.3, depth - 1.1, 0.4, deck, 2, 0.26);
  kit.box(accent!, [0.5, deck, 0.4], [width - 0.5, deck + 0.5, depth - 0.4]);
  const r = 1.85;
  for (const x of [width / 2 - 2.05, width / 2 + 2.05]) {
    for (const z of [depth / 2 - 1.75, depth / 2 + 1.75]) {
      kit.sphere(body!, [x, deck + 0.4 + r, z], r, { detail: 6 });
      kit.torus(accent!, [x, deck + 0.4 + r, z], r, 0.12);
      kit.cylinder(accent!, [x, deck + 0.4 + 2 * r, z], 0.4, 0.3);
    }
  }
  rail(
    kit,
    accent!,
    [
      [0.6, depth - 0.5],
      [width - 0.6, depth - 0.5],
      [width - 0.6, 0.5],
    ],
    deck + 0.5,
    1,
  );
  // A bolt on a sign: it's quick.
  kit.box(accent!, [width / 2 - 1.3, 1.6, depth - 1.1], [width / 2 + 1.3, 5.2, depth - 0.8]);
  const c = width / 2;
  kit.animate(
    "throb",
    [c, 3.4, depth - 0.78],
    (bolt) => {
      bolt.slab(
        light!,
        [
          [c + 0.5, 4.8],
          [c - 0.8, 3.2],
          [c, 3.2],
          [c - 0.5, 2],
          [c + 0.8, 3.6],
          [c, 3.6],
        ],
        depth - 0.85,
        depth - 0.7,
        { surface: "glow" },
      );
    },
    { period: 1.5 },
  );
};

/** An open hopper on legs, filled with cartons. */
export const bucket: Model = (kit, { body, accent }, _theme, { width, depth, height }) => {
  plinth(kit, accent!, 0.3, 0.3, width - 0.3, depth - 0.3, 0.3);
  const [x, z] = [width / 2, depth / 2];
  truss(kit, accent!, 2.2, 2.2, width - 2.2, depth - 2.2, 0.3, 4, 1, 0.3);
  const rim = height - 1.6;
  const r = Math.min(width, depth) / 2 - 0.4;
  kit.lathe(
    body!,
    [x, 0, z],
    [
      [0, 2.8],
      [1.6, 2.8],
      [r - 0.5, rim],
      [r - 0.9, rim],
      [1.3, 3.6],
      [0, 3.6],
    ],
    { sides: 32 },
  );
  kit.torus(accent!, [x, rim, z], r - 0.6, 0.35);
  for (const [cx, cz, y, s] of [
    [-2.4, -1.4, 0, 2.3],
    [0.2, -2.4, 0.3, 2],
    [-0.8, 0.5, 0.6, 2.5],
    [1.2, -0.4, 0, 2.2],
  ] as const) {
    const load = (on: typeof kit) => crate(on, accent!, body!, [x + cx, rim - 1.8 + y, z + cz], s, s, s);
    // The topmost carton is still settling.
    if (y === 0.6) kit.animate("bob", [0, 0, 0], load, { period: 3 });
    else load(kit);
  }
  kit.cylinder(accent!, [x, 2.2, z], 0.8, 1.4);
};

/** Cartons waiting their turn under a scanning arch. */
export const queue: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const y = 1.7;
  belt(kit, accent!, body!, 0.2, width - 0.2, 0.7, depth - 0.7, y);
  // Spaced evenly and moved on by one place, so the line never seems to restart.
  kit.animate(
    "slide",
    [0, 0, 0],
    (line) => {
      for (const x of [0.8, 3.8, 6.8]) crate(line, accent!, body!, [x, y, 1.3], 2.2, 1.7, depth - 2.6);
    },
    { period: 2, by: [3, 0, 0] },
  );
  const at = width - 3.4;
  for (const z of [0.1, depth - 0.9]) kit.box(body!, [at, 0, z], [at + 2.2, height, z + 0.8]);
  kit.box(body!, [at, height - 1.1, 0.1], [at + 2.2, height, depth - 0.1]);
  stripes(kit, accent!, at + 0.15, height - 0.95, at + 2.1, height - 0.2, depth - 0.1, 0.3);
  rod(kit, accent!, [at + 1.1, height, 1], [at + 1.1, height + 0.5, 1], 0.2);
  kit.animate("blink", [0, 0, 0], (lamp) => beacon(lamp, accent!, light!, [at + 1.1, height + 0.4, 1], 0.4), {
    period: 2,
  });
};
