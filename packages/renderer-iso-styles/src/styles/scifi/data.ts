/** Database, cache, bucket and queue. */
import type { Point } from "../../kit.ts";
import type { Model } from "../../style.ts";
import {
  aerial,
  AMBER,
  bolts,
  casing,
  CREAM,
  DARK,
  disc,
  front,
  GREEN,
  grille,
  hose,
  keys,
  leds,
  MECH,
  plate,
  RED,
  scan,
  SCREEN,
  screen,
  shade,
  side,
  skid,
  STEEL,
  sticker,
  top,
} from "./parts.ts";

/** Three storage drums stacked on dark necks, each with a readout and lamps round it. */
export const database: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [cx, cz] = [width / 2, depth / 2];
  const r = width / 2 - 0.25;
  const tall = (height - 0.4) / 3;
  kit.cylinder(DARK, [cx, height / 2, cz], r - 0.8, height - 0.8, { sides: 16 });
  for (let i = 0; i < 3; i++) {
    const y = i * tall;
    kit.cylinder(body!, [cx, y + tall * 0.42, cz], r, tall * 0.62, {
      fade: { colour: shade(body!), along: [-1, 0, -0.4] },
    });
    kit.cylinder(accent!, [cx, y + tall * 0.8, cz], r + 0.15, tall * 0.16);
    kit.cylinder(MECH, [cx, y + tall * 0.07, cz], r - 0.25, tall * 0.1, { sides: 16 });

    casing(kit, DARK, [cx - 1.3, y + tall * 0.2, cz + r - 0.5], [cx + 1.3, y + tall * 0.56, cz + r + 0.15], 0.15, "z");
    for (let k = 0; k < 4; k++)
      plate(
        kit,
        k === i ? AMBER : light!,
        front(cz + r + 0.15),
        cx - 1.05 + k * 0.55,
        y + tall * 0.28,
        cx - 0.65 + k * 0.55,
        y + tall * 0.48,
        0.08,
        true,
      );
  }
  /** Lamps round each drum: the dark ones stay, the green and red blink by turns. */
  const lamps = (on: typeof kit, pick: (k: number) => string | undefined) => {
    for (let i = 0; i < 3; i++) {
      for (let k = 0; k < 14; k++) {
        const colour = pick(k);
        const a = (k / 14) * Math.PI * 2;
        if (colour)
          on.sphere(colour, [cx + Math.cos(a) * r, i * tall + tall * 0.62, cz + Math.sin(a) * r], 0.2, {
            surface: "glow",
            detail: 0,
            edges: false,
          });
      }
    }
  };
  lamps(kit, (k) => (k % 5 !== 1 && k % 2 ? DARK : undefined));
  kit.animate("blink", [0, 0, 0], (on) => lamps(on, (k) => (k % 5 !== 1 && !(k % 2) ? GREEN : undefined)), {
    period: 1.8,
  });
  kit.animate("blink", [0, 0, 0], (on) => lamps(on, (k) => (k % 5 === 1 ? RED : undefined)), { period: 2.7 });
  const lid = height - 0.35;
  kit.cylinder(accent!, [cx, lid, cz], r - 0.5, 0.5);
  kit.cylinder(DARK, [cx, lid + 0.3, cz], 1.4, 0.15, { sides: 14 });
  kit.cylinder(light!, [cx, lid + 0.4, cz], 0.7, 0.15, { sides: 14, surface: "glow" });
  hose(kit, [
    [cx + r - 0.2, tall * 2.5, cz + 0.5],
    [width + 0.2, tall * 1.8, cz + 1],
    [cx + r - 0.2, tall * 0.6, cz + 1.4],
  ]);
};

/** Fast storage: a bank of capacitors with a charged bolt standing over them. */
export const cache: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  skid(kit, 0, 0, width, depth, body);
  const z1 = depth - 0.5;
  casing(kit, body!, [0.6, 1.3, 1], [width - 0.6, 3.8, z1], 0.8);
  const face = front(z1);
  screen(kit, face, 1.3, 1.6, 4.6, 3.5);
  scan(kit, face, 1.3, 1.6, 4.6, 3.5);
  keys(kit, face, 5.2, 1.85, 4, 3, 0.48);
  leds(kit, face, 7.6, 2.9, 5);
  grille(kit, face, 7.5, 1.6, 10.4, 2.5);
  for (const x of [1.7, width - 1.7]) {
    for (const z of [1.9, depth - 1.7]) {
      kit.cylinder(accent!, [x, 4.6, z], 0.75, 1.6, { sides: 12 });
      kit.cylinder(DARK, [x, 4.7, z], 0.8, 0.25, { sides: 12 });
    }
  }
  kit.animate("blink", [0, 0, 0], (caps) => {
    for (const x of [1.7, width - 1.7]) {
      for (const z of [1.9, depth - 1.7])
        caps.cylinder(light!, [x, 5.55, z], 0.5, 0.35, { sides: 10, surface: "glow", edges: false });
    }
  });
  casing(kit, DARK, [3.2, 3.7, 2], [width - 3.2, 4.5, 3.8], 0.3);
  const y = (v: number) => 4.2 + v * (height - 4.2);
  const bolt: [number, number][] = [
    [6.4, y(1)],
    [3.6, y(0.45)],
    [5.6, y(0.45)],
    [4.8, y(0)],
    [8.4, y(0.6)],
    [6.4, y(0.6)],
    [8.2, y(1)],
  ];
  kit.animate("throb", [6, y(0.5), 2.85], (charge) => charge.slab(light!, bolt, 2.4, 3.3), { period: 1.5 });
  hose(
    kit,
    [
      [3.4, 4.3, 2.6],
      [2.6, 5.6, 2.4],
      [1.7, 5.6, 1.9],
    ],
    0.2,
  );
  hose(
    kit,
    [
      [width - 3.4, 4.3, 2.6],
      [width - 2.6, 5.6, 2.4],
      [width - 1.7, 5.6, 1.9],
    ],
    0.2,
  );
};

/** An open bin, heaped with glowing data cells. */
export const bucket: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [cx, cz] = [width / 2, depth / 2];
  const r = width / 2 - 0.3;
  const brim = height - 2.6;
  kit.lathe(
    body!,
    [cx, 0, cz],
    [
      [0, 0],
      [r * 0.68, 0],
      [r, brim],
      [r - 0.5, brim],
      [r * 0.6, 1],
      [0, 1],
    ],
    { sides: 12, fade: { colour: shade(body!), along: [-1, 0, -0.4] } },
  );
  kit.cylinder(DARK, [cx, 0.35, cz], r * 0.75, 0.7, { sides: 12 });
  kit.torus(accent!, [cx, brim, cz], r - 0.2, 0.42);
  kit.torus(DARK, [cx, brim * 0.45, cz], r * 0.83, 0.18);
  kit.cylinder(DARK, [cx, brim - 1.6, cz], r - 0.75, 0.3, { sides: 12 });
  const cells = [
    [-2, -1.4, 0],
    [0.2, -2.1, 0.7],
    [1.9, -0.6, 0.1],
    [-0.5, 0, 1.2],
    [-2.2, 1.2, 0.4],
    [1.3, 1.6, 0.6],
    [-0.3, 2.3, -0.1],
  ] as const;
  // The cells jostle, in two lots.
  for (const odd of [0, 1]) {
    kit.animate(
      "bob",
      [0, 0, 0],
      (heap) => {
        cells.forEach(([x, z, lift], i) => {
          if (i % 2 !== odd) return;
          const [px, py, pz] = [cx + x, brim - 1.1 + lift, cz + z];
          casing(
            heap,
            i % 3 === 0 ? SCREEN : i % 3 === 1 ? light! : CREAM,
            [px - 0.75, py - 0.7, pz - 0.75],
            [px + 0.75, py + 0.7, pz + 0.75],
            0.2,
          );
          plate(heap, i % 2 ? RED : GREEN, top(py + 0.7), px - 0.3, pz - 0.15, px + 0.3, pz + 0.15, 0.06, true);
        });
      },
      { period: odd ? 2.6 : 3.4 },
    );
  }
  // A service box bolted to the front.
  const z = cz + r * 0.93;
  casing(kit, accent!, [cx - 2, 1.6, z - 1.2], [cx + 2, brim - 1.4, z + 0.3], 0.3, "z");
  const face = front(z + 0.3);
  screen(kit, face, cx - 1.6, 3.2, cx + 1.6, brim - 1.8);
  scan(kit, face, cx - 1.6, 3.2, cx + 1.6, brim - 1.8);
  leds(kit, face, cx - 1.3, 2.2, 5);
  const handle: Point[] = [0, 1, 2, 3, 4].map((i) => {
    const a = (i / 4) * Math.PI;
    return [cx - Math.cos(a) * (r - 0.1), brim + Math.sin(a) * 2.35, cz - 0.6 - Math.sin(a) * 0.8];
  });
  hose(kit, handle, 0.28, STEEL);
};

/** A conveyor: sealed message pods riding the belt between two drive housings. */
export const queue: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  casing(kit, DARK, [0.5, 0, 0.6], [width - 0.5, 1.2, depth - 0.6], 0.4);
  casing(kit, accent!, [0, 0.9, 0.1], [width, 1.6, 1], 0.3);
  casing(kit, accent!, [0, 0.9, depth - 1], [width, 1.6, depth - 0.1], 0.3);
  for (let x = 0.9; x < width - 0.6; x += 0.9)
    kit.cylinder(STEEL, [x, 1.3, depth / 2], 0.28, depth - 1.6, { axis: "z", sides: 8, edges: false });
  const face = front(depth - 0.1);
  for (let x = 1; x < width - 1; x += 2.2) disc(kit, DARK, face, x, 0.65, 0.55, 0.15);
  for (let x = 1; x < width - 1; x += 2.2) disc(kit, AMBER, face, x, 0.65, 0.22, 0.22);
  // Spaced evenly and moved on by one place, so the line never seems to restart.
  kit.animate(
    "slide",
    [0, 0, 0],
    (line) => {
      for (const [i, x] of [0.2, 3.7, 7.2].entries()) {
        casing(line, body!, [x, 1.6, 0.9], [x + 2.9, height - 0.4, depth - 0.9], 0.6, "z");
        casing(line, accent!, [x + 0.4, height - 0.5, 1.2], [x + 2.5, height, depth - 1.2], 0.3);
        const panel = front(depth - 0.9);
        screen(line, panel, x + 0.3, 2.4, x + 1.85, height - 0.9);
        for (let k = 0; k <= i; k++)
          plate(line, light!, panel, x + 2.05, 2.8 + k * 0.4, x + 2.55, 3.05 + k * 0.4, 0.15, true);
        grille(line, top(height), x + 0.6, 1.6, x + 2.3, depth - 1.6);
      }
    },
    { period: 3, by: [3.5, 0, 0] },
  );
  bolts(kit, side(width), -depth + 0.9, 0.2, -0.9, 1.4, 0.3);
  aerial(kit, width - 0.4, 1.5, 0.5, height - 1.8, GREEN);
};
