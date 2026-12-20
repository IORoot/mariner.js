/** Database, cache, bucket and queue: stacked drums, a memory rack, a reagent pail and a sample conveyor. */
import type { Model } from "../../style.ts";
import {
  CASE,
  DARK,
  DEEP,
  dot,
  drum,
  feet,
  FOOT,
  front,
  patch,
  right,
  rounded,
  shadow,
  slots,
  soft,
  STONE,
  TAUPE,
  top,
  winking,
} from "./parts.ts";

export const database: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [x, z] = [width / 2, depth / 2];
  const r = Math.min(width, depth) / 2 - 0.3;
  shadow(kit, x - r, z - r, x + r, z + r, r);
  drum(kit, DARK, x, z, r, 0, 0.8);
  const each = (height - 1.2) / 3;
  for (let i = 0; i < 3; i++) {
    const y = 0.8 + i * each;
    drum(kit, accent!, x, z, r - 0.35, y, y + 0.55, 0.05);
    drum(kit, body!, x, z, r, y + 0.45, y + each + 0.02, 0.3);
    const face = front(z + r - 0.08);
    patch(kit, DEEP, face, x - 1.1, y + 1.1, x + 0.2, y + 1.55, 0.12);
  }
  for (const [drums, period] of [
    [[0, 2], 2.4],
    [[1], 1.7],
  ] as const) {
    winking(kit, period, (lamps) => {
      for (const i of drums) dot(lamps, light!, front(z + r - 0.08), x + 0.8, 0.8 + i * each + 1.3, 0.24, 0.16, "glow");
    });
  }
  drum(kit, STONE, x, z, r - 0.8, height - 0.45, height - 0.15, 0.1);
  drum(kit, accent!, x, z, 0.9, height - 0.3, height, 0.12);
};

/** Fast memory: cartridges stood in a rack, with a bolt on its front. */
export const cache: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  feet(kit, 0.2, 0.3, width - 0.2, depth - 0.2);
  const deck = 3.8;
  kit.box(body!, [0.2, FOOT, 0.3], [width - 0.2, deck, depth - 0.2], { bevel: 0.5 });
  kit.box(accent!, [0.6, deck - 0.1, 0.7], [width - 0.6, deck + 0.3, depth - 0.6], { bevel: 0.12 });
  for (let i = 0; i < 6; i++) {
    const x = 1.2 + i * ((width - 3) / 5);
    kit.box(DARK, [x, deck, 1.1], [x + 0.6, height - 0.7, depth - 1], { bevel: 0.14 });
    kit.box(STONE, [x - 0.04, height - 1.1, 1.06], [x + 0.64, height, depth - 0.96], { bevel: 0.2 });
  }
  for (const [odd, period] of [
    [0, 1.5],
    [1, 2.1],
  ] as const) {
    winking(kit, period, (lamps) => {
      for (let i = odd; i < 6; i += 2)
        dot(lamps, light!, front(depth - 0.96), 1.5 + i * ((width - 3) / 5), height - 0.55, 0.2, 0.12, "glow");
    });
  }
  const face = front(depth - 0.2);
  patch(kit, DEEP, face, 1, 0.9, 4.4, 3.4, 0.14);
  const bolt = [
    [3.1, 3.25],
    [1.9, 2],
    [2.6, 2],
    [2.2, 1.05],
    [3.6, 2.4],
    [2.8, 2.4],
    [3.6, 3.25],
  ] as const;
  kit.animate(
    "throb",
    [2.7, 2.15, depth],
    (charge) => soft(charge, "#f2c14e", bolt, depth - 0.1, depth + 0.15, 0.04, "glow"),
    { period: 2 },
  );
  slots(kit, face, width - 5.4, 1.2, width - 2.6, 3, 4);
  dot(kit, accent!, face, width - 1.4, 2.6, 0.45, 0.3);
  slots(kit, right(width - 0.2), 1.3, 1.3, depth - 1.3, 3, 3);
};

export const bucket: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [x, z] = [width / 2, depth / 2];
  const r = Math.min(width, depth) / 2 - 0.4;
  const rim = height - 2.4;
  const foot = r * 0.74;
  shadow(kit, x - foot, z - foot, x + foot, z + foot, foot);
  kit.lathe(
    body!,
    [x, 0, z],
    [
      [0, 0],
      [foot - 0.25, 0],
      [foot, 0.3],
      [r, rim],
    ],
    { sides: 40 },
  );
  // A thick rim round a dark mouth.
  kit.lathe(
    accent!,
    [x, 0, z],
    [
      [r, rim - 0.2],
      [r + 0.35, rim],
      [r + 0.35, rim + 0.6],
      [r + 0.1, rim + 0.85],
      [r - 0.45, rim + 0.85],
      [r - 0.6, rim + 0.5],
    ],
    { sides: 40 },
  );
  kit.lathe(
    TAUPE,
    [x, 0, z],
    [
      [r - 0.6, rim + 0.55],
      [r - 1.1, rim - 1.6],
    ],
    { sides: 40 },
  );
  drum(kit, DARK, x, z, r - 1.05, rim - 1.8, rim - 1.5, 0.05);
  // Objects dropping in.
  kit.animate(
    "slide",
    [0, 0, 0],
    (dropping) => {
      dropping.box(accent!, [x - 1.6, rim + 2.2, z - 0.3], [x - 0.5, rim + 3, z + 0.7], { bevel: 0.2 });
      dropping.box(light!, [x + 0.7, rim + 1.6, z - 1.2], [x + 1.6, rim + 2.3, z - 0.3], { bevel: 0.2 });
    },
    { period: 2.5, by: [0, -3.2, 0] },
  );
  const arc = Array.from({ length: 13 }, (_, i) => {
    const a = (i / 12) * Math.PI;
    return [x - Math.cos(a) * (r + 0.3), rim + 0.3 + Math.sin(a) * 1.9, z] as const;
  });
  kit.tube(DARK, arc, 0.2);
  kit.cylinder(STONE, [x, rim + 2.2, z], 0.4, 2.4, { axis: "x", sides: 16 });
  for (const side of [-1, 1])
    kit.cylinder(DARK, [x + side * (r + 0.35), rim + 0.3, z], 0.5, 0.35, { axis: "x", sides: 16 });
  const mid = foot + (r - foot) * 0.5;
  patch(kit, CASE === body ? STONE : CASE, front(z + mid - 0.1), x - 1.8, 2.2, x + 1.8, 5, 0.25);
  patch(kit, accent!, front(z + mid + 0.15), x - 1.3, 3.8, x + 1.3, 4.4, 0.08);
  patch(kit, TAUPE, front(z + mid + 0.15), x - 1.3, 2.8, x + 0.4, 3.2, 0.08);
  winking(kit, 2, (lamp) => dot(lamp, light!, front(z + mid + 0.15), x + 1.05, 3, 0.28, 0.1, "glow"));
};

/** A short conveyor with sample bottles waiting in line. */
export const queue: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  feet(kit, 0.2, 0.3, width - 0.2, depth - 0.3);
  const deck = 2;
  kit.box(body!, [0.2, FOOT, 0.3], [width - 0.2, deck, depth - 0.3], { bevel: 0.35 });
  kit.prism(DARK, rounded(0.6, 0.8, width - 3.2, depth - 0.8, 0.3), deck - 0.1, deck + 0.15);
  for (const z of [0.5, depth - 0.85])
    kit.box(accent!, [0.3, deck, z], [width - 3.2, deck + 0.55, z + 0.35], { bevel: 0.12 });
  // Each moves up a place, the foremost into the reader.
  kit.animate(
    "slide",
    [0, 0, 0],
    (bottles) => {
      for (let i = 0; i < 4; i++) {
        const x = 1.7 + i * 2.2;
        drum(bottles, CASE, x, depth / 2, 0.75, deck, height - 1.2, 0.3);
        drum(bottles, STONE, x, depth / 2, 0.78, deck + 0.8, deck + 1.6, 0.05);
        drum(bottles, accent!, x, depth / 2, 0.55, height - 1.3, height - 0.4, 0.15);
      }
    },
    { period: 2.5, by: [2.2, 0, 0] },
  );
  // The reader they pass into.
  kit.box(body!, [width - 3.3, deck - 0.1, 0.3], [width - 0.2, height, depth - 0.3], { bevel: 0.5 });
  patch(kit, DEEP, front(depth - 0.3), width - 2.8, deck + 0.7, width - 0.8, height - 0.6, 0.14);
  winking(kit, 2.5, (lamp) => dot(lamp, light!, front(depth - 0.16), width - 1.8, deck + 1.55, 0.38, 0.1, "glow"));
  patch(kit, accent!, top(height), width - 2.8, 1, width - 0.8, depth - 1, 0.1);
  slots(kit, front(depth - 0.3), 1, 0.9, 5, 1.6, 2);
  slots(kit, right(width - 0.2), 1.2, 1, depth - 1.2, 2.6, 3);
};
