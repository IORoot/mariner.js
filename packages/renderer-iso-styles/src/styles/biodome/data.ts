/** Database, cache, bucket and queue. */
import type { Model } from "../../style.ts";
import { mix } from "../../themes.ts";
import {
  bubbles,
  bush,
  DARK,
  front,
  HULL,
  knob,
  lamps,
  moss,
  plate,
  plinth,
  porthole,
  SAGE,
  screen,
  side,
  SLATE,
  soft,
  vine,
} from "./parts.ts";

/** Three round tanks of water, stacked, each with a window. */
export const database: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [cx, cz] = [width / 2, depth / 2];
  const r = Math.min(cx, cz) - 0.35;
  plinth(kit, width, depth, 0.6, SAGE, 0.05);
  const tall = (height - 1.4) / 3;
  for (let i = 0; i < 3; i++) {
    const y = 0.6 + i * tall;
    kit.cylinder(body!, [cx, y + (tall - 0.55) / 2, cz], r, tall - 0.55, { sides: 32, ...soft(body!) });
    kit.cylinder(accent!, [cx, y + tall - 0.3, cz], r - 0.35, 0.55, { sides: 32, edges: false });
    // A window curved round the front.
    for (const a of [0.5, 1.05]) {
      const [x, z] = [cx + Math.sin(a) * r, cz + Math.cos(a) * r];
      kit.sphere(light!, [x, y + (tall - 0.55) / 2, z], 0.55, {
        detail: 2,
        scale: [0.8, 1, 0.8],
        surface: "glow",
        fade: { colour: "#e4fbf2", along: [0, 1, 0] },
        edges: false,
      });
    }
  }
  // Bubbles in the middle window of each tank.
  const spots = [0, 1, 2].map(
    (i) =>
      [
        cx + Math.sin(0.5) * (r + 0.55),
        0.6 + i * tall + (tall - 0.55) / 2 - 0.5,
        cz + Math.cos(0.5) * (r + 0.55),
      ] as const,
  );
  bubbles(kit, spots, 0.35, 1.5, "#ffffff", 0.16);
  const top = height - 0.8;
  kit.cylinder(body!, [cx, top + 0.15, cz], r + 0.1, 0.5, { sides: 32 });
  moss(kit, cx, top + 0.4, cz, r * 0.75, r * 0.75, 2);
  kit.animate(
    "throb",
    [cx - 0.9, top + 0.3, cz - 0.5],
    (leaves) => bush(leaves, cx - 0.9, top + 0.3, cz - 0.5, 0.8, 3),
    { period: 4 },
  );
  vine(kit, front(cz + r), cx - 1.2, top + 0.2, 3, 6, -0.1);
};

/** A bolt of lightning standing on a squat tank: the same data, but quick. */
export const cache: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [cx, z1] = [width / 2, depth - 0.3];
  plinth(kit, width, depth, 3, body, 0.3);
  const face = front(z1);
  screen(kit, face, 1.6, 0.6, 6.4, 2.5, light);
  for (const x of [7.8, 8.8]) knob(kit, face, x, 1.5, 0.35, SLATE);
  lamps(kit, face, [[9.8, 1.5]], 0.4, accent!, 1.5);
  bubbles(kit, [face.at(2.6, 0.9, 0.45), face.at(5.4, 1, 0.45)], 0.45, 1.5, "#ffffff", 0.18);
  kit.cylinder(DARK, [cx, 3.2, depth / 2], 2, 0.4);
  const outline: [number, number][] = [
    [5.6, 11],
    [9.3, 11],
    [6.9, 7.2],
    [9.4, 7.2],
    [3.6, 0],
    [5.4, 5],
    [2.8, 5],
  ];
  const rise = (height - 3.3) / 11;
  kit.animate(
    "throb",
    [6, 3.3 + 5.5 * rise, depth / 2],
    (bolt) => {
      bolt.slab(
        accent!,
        outline.map(([x, y]) => [x, 3.3 + y * rise]),
        depth / 2 - 0.8,
        depth / 2 + 0.8,
        {
          fade: { colour: "#ffe08a", along: [0, 1, 0] },
        },
      );
    },
    { period: 1.8 },
  );
  moss(kit, width - 2.6, 3, depth / 2, 1.6, 1.8, 4);
  bush(kit, width - 2.4, 3, depth / 2 - 0.6, 0.95, 5);
  bush(kit, 1.9, 3, depth / 2 + 0.6, 0.65, 8);
  vine(kit, face, width - 1.3, 2.9, 2.4, 3, 0.2);
};

/** A round pail of a tank, brim full, with a handle. */
export const bucket: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [cx, cz] = [width / 2, depth / 2];
  const r = Math.min(cx, cz) - 0.3;
  const brim = height * 0.66;
  plinth(kit, width, depth, 0.4, SAGE, 0.3);
  kit.lathe(
    body!,
    [cx, 0.4, cz],
    [
      [0.1, 0],
      [r * 0.68, 0],
      [r * 0.76, 0.5],
      [r - 0.1, brim - 0.5],
      [r, brim],
    ],
    { sides: 36, ...soft(body!, 0.4) },
  );
  kit.torus(HULL, [cx, brim + 0.4, cz], r - 0.15, 0.38);
  kit.cylinder(light!, [cx, brim + 0.15, cz], r - 0.35, 0.2, {
    sides: 36,
    surface: "glow",
    fade: { colour: "#d8f7ee", along: [1, 0, 1] },
  });
  // Lily pads riding the water.
  kit.animate(
    "bob",
    [0, 0, 0],
    (pads) => {
      for (const [x, z, size] of [
        [-1, -0.6, 1.2],
        [1.6, 1.2, 0.7],
      ] as const)
        moss(pads, cx + x, brim + 0.45, cz + z, size, size * 0.8, x + 4);
    },
    { period: 3 },
  );
  kit.torus(accent!, [cx, 2.2, cz], r * 0.85, 0.28);
  porthole(kit, front(cz + r - 0.55), cx + 0.8, brim * 0.62, 1.15, light);
  bubbles(kit, [front(cz + r - 0.55).at(cx + 0.8, brim * 0.62 - 0.55, 0.5)], 0.4, 1.5, "#ffffff", 0.18);
  const handle = Array.from({ length: 13 }, (_, i): [number, number, number] => {
    const a = (i / 12) * Math.PI;
    return [cx - Math.cos(a) * (r - 0.1), brim + 0.2 + Math.sin(a) * (height - brim - 0.6), cz];
  });
  kit.tube(DARK, handle, 0.22);
  kit.cylinder(accent!, [cx, height - 0.4, cz], 0.45, 2.4, { axis: "x", sides: 12 });
  for (const s of [-1, 1]) kit.sphere(accent!, [cx + s * (r - 0.1), brim + 0.2, cz], 0.5, { edges: false });
  vine(kit, front(cz + r - 0.2), cx - 1.8, brim + 0.3, 3.2, 5, 0);
};

/** Parcels in a line along a trough, out of one hatch and into another. */
export const queue: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  plinth(kit, width, depth, 1.1, body, 0.1);
  const face = front(depth - 0.1);
  for (let x = 1; x < width - 1.5; x += 1.5) knob(kit, face, x + 0.3, 0.55, 0.28, DARK);
  plate(kit, DARK, side(width - 0.1), 1.3, 0.3, depth - 1.3, 0.8, 0.2);
  kit.box(SLATE, [0.6, 1.1, 0.8], [width - 0.6, 1.35, depth - 0.8]);
  // Spaced evenly and moved on by one place, so the line never seems to restart.
  kit.animate(
    "slide",
    [0, 0, 0],
    (line) => {
      for (let i = 0; i < 3; i++) {
        const x = 0.8 + i * 3.4;
        const colour = i === 1 ? mix(accent!, "#ffffff", 0.35) : accent!;
        line.box(colour, [x, 1.4, 0.9], [x + 2.6, height - 0.3, depth - 0.9], {
          bevel: 0.9,
          edges: false,
          ...soft(colour),
        });
        plate(line, HULL, front(depth - 0.9), x + 0.5, 2, x + 2.1, height - 1.2, 0.3, 0.1);
        screen(line, front(depth - 0.85), x + 0.55, 2.05, x + 2.05, height - 1.25, light);
      }
    },
    { period: 3, by: [3.4, 0, 0] },
  );
  for (const x of [4.1, 7.5, 10.9])
    kit.cylinder(SAGE, [x, 1.2, depth / 2], 0.22, depth - 1.8, { axis: "z", sides: 10 });
  moss(kit, width - 1.2, 1.1, depth - 1, 0.9, 0.7, 6);
  bush(kit, 0.7, 1, depth - 0.9, 0.55, 3);
};
