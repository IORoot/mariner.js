/** Database, cache, bucket and queue. */
import type { Model } from "../../style.ts";
import {
  casing,
  code,
  CREAM,
  disc,
  front,
  gauge,
  lamp,
  NAVY,
  plate,
  screen,
  screws,
  shadow,
  side,
  SLATE,
  STEEL,
  stick,
  stroke,
  top,
  vents,
  wheel,
  YELLOW,
} from "./parts.ts";

/** Three fat round tins stacked, with a gauge strapped to the front. */
export const database: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [cx, cz, r] = [width / 2, depth / 2, width / 2 - 0.3];
  shadow(kit, cx - r * 0.8, cz - r * 0.8, cx + r * 0.8, cz + r * 0.8, 1.6);
  const tall = (height - 0.3) / 3;
  for (let i = 0; i < 3; i++) {
    const y = i * tall;
    kit.cylinder(NAVY, [cx, y + 0.25, cz], r - 0.35, 0.5);
    kit.lathe(
      body!,
      [cx, y + 0.4, cz],
      [
        [0, 0],
        [r - 0.3, 0],
        [r, 0.3],
        [r, tall - 0.6],
        [r - 0.3, tall - 0.3],
        [0, tall - 0.3],
      ],
    );
    for (const at of [0.7, tall + 0.1]) kit.torus(NAVY, [cx, y + at, cz], r + 0.01, 0.06);
    // A lamp to each tin, round to the right.
    const [dx, dz] = [Math.sin(1.05) * r, Math.cos(1.05) * r];
    kit.torus(NAVY, [cx + dx, y + tall / 2 + 0.3, cz + dz], 0.36, 0.08, { axis: "z" });
  }
  for (const [tins, period] of [
    [[0, 2], 2.4],
    [[1], 1.7],
  ] as const) {
    kit.animate(
      "blink",
      [cx, height / 2, cz],
      (lamps) => {
        for (const i of tins)
          lamps.sphere(light!, [cx + Math.sin(1.05) * r, i * tall + tall / 2 + 0.3, cz + Math.cos(1.05) * r], 0.34, {
            surface: "glow",
          });
      },
      { period },
    );
  }
  kit.cylinder(accent!, [cx, height, cz], r * 0.62, 0.3);
  kit.cylinder(SLATE, [cx - 0.6, height + 0.35, cz - 0.3], 0.5, 0.4, { sides: 10 });
  const face = front(cz + r);
  screen(kit, face, cx - 1.7, tall + 0.6, cx + 1.3, tall * 2 + 0.1);
  code(kit, face, "DB", cx - 1.05, tall + 1.1, 1.2, 0.26);
};

/** A fat power cell: the same data, but charged and ready. A bolt stands on top. */
export const cache: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [x0, x1, z0, z1] = [0.4, width - 0.4, 0.4, depth - 0.4];
  shadow(kit, x0, z0, x1, z1);
  for (const x of [x0 + 0.4, x1 - 2]) casing(kit, NAVY, [x, 0, z0 + 0.3], [x + 1.6, 0.8, z1 - 0.3], 0.25);
  const lid = height * 0.56;
  casing(kit, body!, [x0, 0.6, z0], [x1, lid, z1], 0.7);
  const face = front(z1);
  screen(kit, face, x0 + 0.6, 1.5, x0 + 7, lid - 0.7);
  code(kit, face, "99%", x0 + 1.1, 2.2, 1.3, 0.26);
  gauge(kit, face, x0 + 4.3, 2.2, 2.1, 1.3, 0.26);
  lamp(kit, face, x1 - 2, (lid + 0.6) / 2, 1);
  vents(kit, side(x1), -z1 + 1.1, 1.6, lid - 1, 6);
  screws(kit, face, x0, 0.6, x1, lid);
  casing(kit, accent!, [x0 + 0.4, lid, z0 + 0.3], [x1 - 0.4, lid + 0.9, z1 - 0.3], 0.3);
  for (const x of [x0 + 1.4, x1 - 1.4]) {
    kit.cylinder(STEEL, [x, lid + 1.2, depth / 2], 0.55, 0.6, { sides: 12 });
    kit.cylinder(CREAM, [x, lid + 1.6, depth / 2], 0.28, 0.3, { sides: 10 });
  }
  const tall = height - lid - 0.9;
  const bolt: [number, number][] = [
    [3, 1],
    [1, 0.45],
    [1.9, 0.45],
    [0.2, 0],
    [1.1, 0.55],
    [0, 0.55],
    [1.6, 1],
  ];
  kit.animate(
    "throb",
    [width / 2, lid + 0.9 + tall * 0.45, depth / 2],
    (charge) =>
      charge.slab(
        light!,
        bolt.map(([x, y]) => [width / 2 - 2 + x * 1.35, lid + 0.9 + y * tall * 0.95]),
        depth / 2 - 0.45,
        depth / 2 + 0.45,
      ),
    { period: 2 },
  );
};

/** An open pail that widens upwards, with a wire handle and a face of its own. */
export const bucket: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [cx, cz, r] = [width / 2, depth / 2, width / 2 - 0.5];
  const rim = height * 0.72;
  shadow(kit, cx - r * 0.65, cz - r * 0.65, cx + r * 0.65, cz + r * 0.65, 2);
  kit.cylinder(NAVY, [cx, 0.4, cz], r * 0.62, 0.8);
  kit.lathe(
    body!,
    [cx, 0.6, cz],
    [
      [0, 0],
      [r * 0.7, 0],
      [r, rim],
      [r - 0.4, rim],
      [r - 0.55, rim - 1],
      [0, rim - 1],
    ],
  );
  kit.cylinder(NAVY, [cx, rim - 0.35, cz], r - 0.62, 0.1, { edges: false });
  kit.torus(accent!, [cx, rim + 0.55, cz], r - 0.15, 0.32);
  kit.torus(accent!, [cx, 1.5, cz], r * 0.75 + 0.05, 0.2);
  const arc = Array.from({ length: 9 }, (_, i): [number, number, number] => {
    const a = (i / 8) * Math.PI;
    return [cx - Math.cos(a) * r, rim + 0.3 + Math.sin(a) * (height - rim - 0.5), cz];
  });
  kit.tube(STEEL, arc, 0.2);
  casing(kit, NAVY, [cx - 1.1, height - 0.55, cz - 0.4], [cx + 1.1, height + 0.05, cz + 0.4], 0.3);
  for (const x of [cx - r, cx + r]) kit.cylinder(CREAM, [x, rim + 0.2, cz], 0.45, 0.6, { axis: "x" });
  // A panel let into the front, standing clear of the slope.
  const face = front(cz + r * 0.93);
  casing(kit, SLATE, [cx - 2.4, 2.4, cz + r * 0.6], [cx + 2.4, 5.4, cz + r * 0.93], 0.4);
  lamp(kit, face, cx - 1.3, 4.2, 0.7);
  lamp(kit, face, cx + 1.3, 4.2, 0.7);
  code(kit, face, "S3-K", cx - 1.4, 2.65, 0.75);
  kit.animate(
    "bob",
    [cx, rim, cz],
    (floating) => {
      for (const [dx, dz] of [
        [-1.6, -0.6],
        [1.2, -1.2],
        [0.3, 1],
      ] as const) {
        casing(
          floating,
          light!,
          [cx + dx - 0.7, rim - 0.1, cz + dz - 0.7],
          [cx + dx + 0.7, rim + 1.2, cz + dz + 0.7],
          0.25,
        );
      }
    },
    { period: 3 },
  );
};

/** A conveyor of rollers carrying three little boxes in line. */
export const queue: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [z0, z1] = [0.3, depth - 0.3];
  shadow(kit, 0.2, z0, width - 0.2, z1);
  casing(kit, accent!, [0.2, 0.3, z0], [width - 0.2, 1.4, z1], 0.55);
  for (let x = 1; x < width - 0.5; x += 2) wheel(kit, [x, 0.65, z1], 0.62, 0.3);
  // Two boxes, each moving up a place.
  kit.animate(
    "slide",
    [0, 0, 0],
    (boxes) => {
      for (let i = 0; i < 2; i++) {
        const x = 0.8 + i * 4.5;
        casing(boxes, body!, [x, 1.4, z0 + 0.3], [x + 3.4, height - 0.3, z1 - 0.3], 0.5);
        const face = front(z1 - 0.3);
        disc(boxes, light!, face, x + 2.6, 2.6, 0.4);
        code(boxes, face, "1", x + 0.6, 2.2, 1.3);
        plate(boxes, NAVY, top(height - 0.3), x + 0.9, z0 + 1.2, x + 2.5, z1 - 1.2, 0.3);
      }
    },
    { period: 3, by: [4.5, 0, 0] },
  );
  stroke(
    kit,
    side(width - 0.2),
    [
      [-3.2, 0.85],
      [-1.6, 0.85],
    ],
    0.06,
  );
};
