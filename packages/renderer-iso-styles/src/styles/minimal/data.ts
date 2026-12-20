/** Database, cache, bucket and queue. */
import type { Point } from "../../kit.ts";
import type { Model } from "../../style.ts";
import { block, chance, DARK, fan, front, lot, LOT, patch, PALE, right, STONE, stroke, unit, WHITE } from "./parts.ts";

/** Points round a circle flat on the ground. */
const ring = (cx: number, y: number, cz: number, radius: number): Point[] =>
  Array.from({ length: 33 }, (_, i) => [
    cx + Math.sin((i / 16) * Math.PI) * radius,
    y,
    cz + Math.cos((i / 16) * Math.PI) * radius,
  ]);

/** Three stacked storage tanks with little windows round each and a yellow lid. */
export const database: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  lot(kit, width, depth);
  const [cx, cz] = [width / 2, depth / 2];
  const r = 2.6;
  const tall = (height - LOT - 0.6) / 3;
  for (let i = 0; i < 3; i++) {
    const y = LOT + i * tall;
    kit.cylinder(body!, [cx, y + tall / 2 - 0.2, cz], r, tall - 0.4, { sides: 40 });
    kit.cylinder(accent!, [cx, y + tall - 0.2, cz], r + 0.22, 0.4, { sides: 40 });
    for (let k = 0; k < 20; k++) {
      const a = (k / 20) * Math.PI * 2;
      const [x, z] = [cx + Math.sin(a) * r, cz + Math.cos(a) * r];
      const v = y + (tall - 0.4) / 2;
      if (chance(i * 31 + k) >= 0.25)
        kit.box(DARK, [x - 0.14, v - 0.35, z - 0.14], [x + 0.14, v + 0.35, z + 0.14], { edges: false });
    }
  }
  // The lit windows, in two sets that come and go.
  for (const odd of [0, 1]) {
    kit.animate(
      "blink",
      [cx, height / 2, cz],
      (lit) => {
        for (let i = 0; i < 3; i++) {
          for (let k = odd; k < 20; k += 2) {
            if (chance(i * 31 + k) >= 0.25) continue;
            const a = (k / 20) * Math.PI * 2;
            const [x, z] = [cx + Math.sin(a) * r, cz + Math.cos(a) * r];
            const v = LOT + i * tall + (tall - 0.4) / 2;
            lit.box(light!, [x - 0.16, v - 0.37, z - 0.16], [x + 0.16, v + 0.37, z + 0.16], {
              surface: "glow",
              edges: false,
            });
          }
        }
      },
      { period: odd ? 3.4 : 2.1 },
    );
  }
  const lid = height - 0.6;
  kit.cylinder(light!, [cx, lid + 0.25, cz], r - 0.35, 0.5, { sides: 40 });
  kit.line(ring(cx, lid + 0.52, cz, 1.6));
  kit.cylinder(WHITE, [cx, lid + 0.75, cz], 0.7, 0.5, { sides: 20 });
  kit.cylinder(accent!, [cx, lid + 1.1, cz], 0.35, 0.3);
  // The outlet pipe.
  kit.tube(
    WHITE,
    [
      [cx + 1.6, 3.2, cz + 2.4],
      [cx + 2, 3.2, cz + 2.9],
      [cx + 2.1, 2.6, cz + 3],
      [cx + 2.1, LOT, cz + 3],
    ],
    0.32,
  );
  for (const y of [LOT + 0.15, 2.1]) kit.cylinder(accent!, [cx + 2.1, y, cz + 3], 0.44, 0.25, { sides: 12 });
};

/** A white express depot with a great lightning bolt on its roof. */
export const cache: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  lot(kit, width, depth);
  const eaves = 3;
  block(kit, body!, accent!, [0.7, 0.7, width - 0.7, depth - 1.1], LOT, eaves, { high: 0.55, lit: 0.25 });
  // Loading doors under a canopy.
  const face = front(depth - 1.1);
  patch(kit, body!, face, 3.6, LOT, 8.4, 2.3, 0.1);
  for (const u of [4, 6.3]) {
    patch(kit, DARK, face, u, LOT, u + 1.7, 1.9, 0.16);
    for (const v of [0.9, 1.3, 1.7]) patch(kit, PALE, face, u + 0.1, v, u + 1.6, v + 0.1, 0.2);
  }
  kit.box(light!, [3.5, 2.2, depth - 1.1], [8.5, 2.45, depth - 0.3]);
  // The bolt.
  const y = eaves + 0.34;
  const rise = height - y;
  const at = (x: number, v: number): [number, number] => [x, y + v * rise];
  kit.animate(
    "throb",
    [6.3, y + rise / 2, 2.8],
    (bolt) =>
      bolt.slab(
        light!,
        [at(6.2, 1), at(8.8, 1), at(7, 0.6), at(8.6, 0.6), at(4.2, 0), at(5.4, 0.42), at(3.8, 0.42)],
        2.3,
        3.3,
      ),
    { period: 2.5 },
  );
  kit.box(accent!, [3.4, y, 2], [6, y + 0.3, 3.6]);
  unit(kit, 1.3, y, 1.4);
  unit(kit, 9.4, y, 2.8, 1.3, 1);
  fan(kit, 10.05, y + 0.52, 3.3, 0.45);
  fan(kit, 1.75, y + 0.52, 1.75, 0.35, 2);
};

/** A great open tub, filled with crates. */
export const bucket: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  lot(kit, width, depth);
  const [cx, cz] = [width / 2, depth / 2];
  const rim = height - 3;
  const [low, high] = [2.9, 4.3];
  const radius = (y: number) => low + ((high - low) * (y - LOT)) / (rim - LOT);
  kit.lathe(
    body!,
    [cx, 0, cz],
    [
      [0, LOT],
      [low, LOT],
      [high, rim],
      [high - 0.4, rim],
      [high - 0.7, rim - 1.2],
      [0, rim - 1.2],
    ],
    { sides: 40 },
  );
  for (const y of [LOT + 0.25, rim * 0.62, rim - 0.1]) kit.torus(accent!, [cx, y, cz], radius(y) + 0.05, 0.22);
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2;
    const at = (y: number): Point => [cx + Math.sin(a) * (radius(y) + 0.02), y, cz + Math.cos(a) * (radius(y) + 0.02)];
    kit.line([at(LOT + 0.5), at(rim * 0.62 - 0.3)]);
  }
  for (const [x, z, h] of [
    [-2.1, -0.9, 1.5],
    [-0.4, -2.2, 2.1],
    [0.1, -0.3, 1.4],
    [1.5, -1.2, 1.8],
    [-1.3, 0.9, 1.9],
    [0.6, 1.3, 1.3],
  ] as const) {
    const colour = h > 1.7 ? light! : h > 1.4 ? WHITE : accent!;
    if (h > 1.7) continue;
    kit.box(colour, [cx + x, rim - 1.2, cz + z], [cx + x + 1.3, rim - 1.2 + h, cz + z + 1.3]);
    stroke(
      kit,
      front(cz + z + 1.3),
      [
        [cx + x + 0.25, rim - 1.45 + h],
        [cx + x + 1.05, rim - 1.45 + h],
      ],
      0.02,
    );
  }
  // The crates just dropped in, settling.
  kit.animate(
    "bob",
    [cx, rim, cz],
    (dropped) => {
      for (const [x, z, h] of [
        [-0.4, -2.2, 2.1],
        [1.5, -1.2, 1.8],
        [-1.3, 0.9, 1.9],
      ] as const) {
        dropped.box(light!, [cx + x, rim - 0.9, cz + z], [cx + x + 1.3, rim - 0.9 + h, cz + z + 1.3]);
        stroke(
          dropped,
          front(cz + z + 1.3),
          [
            [cx + x + 0.25, rim - 1.15 + h],
            [cx + x + 1.05, rim - 1.15 + h],
          ],
          0.02,
        );
      }
    },
    { period: 3.5 },
  );
  // The handle.
  kit.tube(
    DARK,
    [
      [cx - high, rim - 0.4, cz],
      [cx - 3.3, height - 0.9, cz],
      [cx, height, cz],
      [cx + 3.3, height - 0.9, cz],
      [cx + high, rim - 0.4, cz],
    ],
    0.16,
  );
  kit.cylinder(light!, [cx, height, cz], 0.32, 1.8, { axis: "x", sides: 10 });
};

/** A conveyor of parcels waiting their turn to go into the hangar. */
export const queue: Model = (kit, { body, accent, light }, _theme, { width, depth }) => {
  lot(kit, width, depth);
  const [z0, z1] = [1, depth - 1];
  for (let x = 1; x < 10; x += 2) kit.box(DARK, [x, LOT, z0 + 0.3], [x + 0.3, 1.1, z1 - 0.3], { edges: false });
  kit.box(accent!, [0.4, 1.1, z0], [10.2, 1.55, z1]);
  kit.box(PALE, [0.4, 1.55, z0 + 0.3], [10.2, 1.6, z1 - 0.3], { edges: false });
  for (let x = 0.7; x < 10; x += 0.55) patch(kit, WHITE, front(z1), x, 1.22, x + 0.2, 1.42);
  // Parcels moving up into the hangar, one place each time round.
  kit.animate(
    "slide",
    [0, 0, 0],
    (parcels) => {
      for (const x of [0.7, 3.4, 6.1]) {
        parcels.box(light!, [x, 1.6, z0 + 0.55], [x + 1.8, 3.1, z1 - 0.55]);
        parcels.box(WHITE, [x + 0.75, 3.1, z0 + 0.55], [x + 1.05, 3.13, z1 - 0.55], { edges: false });
        patch(parcels, WHITE, front(z1 - 0.55), x + 0.25, 1.9, x + 0.85, 2.3);
      }
    },
    { by: [2.7, 0, 0], period: 2.5 },
  );
  // The hangar: a ribbed arch over the end of the belt.
  const arch = (r: number): [number, number][] =>
    Array.from({ length: 13 }, (_, i) => [
      depth / 2 - Math.cos((i / 12) * Math.PI) * r,
      LOT + Math.sin((i / 12) * Math.PI) * r * 1.6,
    ]);
  kit.slab(body!, arch(2.2), 9.4, width - 0.5, { axis: "x" });
  kit.slab(DARK, arch(1.55), 9.3, 9.4, { axis: "x" });
  for (const x of [9.9, 11.2, 12.5]) kit.slab(accent!, arch(2.3), x, x + 0.25, { axis: "x" });
  patch(kit, light!, right(width - 0.5), depth / 2 - 0.6, LOT, depth / 2 + 0.6, 2, 0.1, true);
  stroke(
    kit,
    right(width - 0.5),
    [
      [depth / 2, LOT],
      [depth / 2, 2],
    ],
    0.14,
  );
  kit.animate(
    "blink",
    [11, 4.2, 2.5],
    (lamp) => lamp.box(light!, [10.6, 3.9, 2.1], [11.4, 4.5, 2.9], { surface: "glow" }),
    { period: 1.6 },
  );
};
