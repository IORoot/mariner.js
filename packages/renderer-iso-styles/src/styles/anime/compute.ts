/** Server, virtual machine, container and function. */
import type { Kit } from "../../kit.ts";
import type { Model } from "../../style.ts";
import {
  casing,
  code,
  dark,
  disc,
  front,
  gauge,
  lamp,
  NAVY,
  OLIVE,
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
} from "./parts.ts";

/** A stack of three modules on stubby feet, headlamps below and a screen above. */
export const server: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [x0, x1, z0, z1] = [0.3, width - 0.3, 0.4, depth - 0.4];
  shadow(kit, x0, z0, x1, z1);
  for (const x of [x0 + 0.2, x1 - 1.1])
    for (const z of [z0 + 0.2, z1 - 1.1]) casing(kit, NAVY, [x, 0, z], [x + 0.9, 0.8, z + 0.9], 0.3);
  const [a, b] = [height * 0.4, height * 0.68];
  casing(kit, body!, [x0, 0.6, z0], [x1, a, z1]);
  casing(kit, accent!, [x0 + 0.1, a, z0 + 0.1], [x1 - 0.1, b, z1 - 0.1], 0.35);
  casing(kit, SLATE, [x0, b, z0], [x1, height - 0.4, z1]);
  const face = front(z1);
  kit.animate(
    "blink",
    face.at(width / 2, 2.1),
    (lamps) => {
      lamp(lamps, face, x0 + 1.05, 2.1, 0.7);
      lamp(lamps, face, x1 - 1.05, 2.1, 0.7);
    },
    { period: 3 },
  );
  vents(kit, face, width / 2 - 0.32, 1.3, 2.9, 2);
  screen(kit, front(z1 - 0.1), x0 + 0.5, a + 0.45, x1 - 1.4, b - 0.4);
  gauge(kit, front(z1 - 0.1), x0 + 0.9, a + 0.85, 1.4, 0.8);
  kit.animate(
    "blink",
    [x1 - 0.8, (a + b) / 2, z1],
    (status) => disc(status, light!, front(z1 - 0.1), x1 - 0.8, (a + b) / 2, 0.35, 0.22),
    { period: 2 },
  );
  code(kit, face, "73LK", x0 + 0.5, b + 0.8, 1);
  screws(kit, face, x0, b, x1, height - 0.4);
  const right = side(x1);
  vents(kit, right, -z1 + 1, 1.4, 3, 6);
  code(kit, right, "SV-1", -z1 + 1.2, b + 0.8, 0.9);
  screws(kit, right, -z1, 0.6, -z0, a);
  casing(kit, NAVY, [x0 + 0.7, height - 0.45, z0 + 0.8], [x1 - 0.7, height, z1 - 0.8], 0.25);
};

/** The small machine that rides in the cage. */
const guest = (kit: Kit, body: string, light: string, width: number, depth: number) => {
  casing(kit, body, [2, 1.5, 2], [width - 2, 5, depth - 2], 0.7);
  const face = front(depth - 2);
  lamp(kit, face, 3, 3.6, 0.65);
  lamp(kit, face, width - 3, 3.6, 0.65);
  vents(kit, face, width / 2 - 0.55, 2, 2.7, 3);
  screen(kit, side(width - 2), -depth + 2.7, 2.4, -2.7, 4.2, light);
  stick(kit, width / 2, 5, depth / 2, 1.1);
};

/** A small machine riding in the roll cage of a bigger one. */
export const vm: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [x0, x1, z0, z1] = [0.5, width - 0.5, 0.5, depth - 0.5];
  shadow(kit, x0, z0, x1, z1);
  casing(kit, accent!, [x0, 0, z0], [x1, 1.5, z1]);
  vents(kit, front(z1), x1 - 2.2, 0.35, 1.15, 4);
  code(kit, front(z1), "VM-8", x0 + 0.6, 0.35, 0.8);
  // The guest, jolting along.
  kit.animate("bob", [width / 2, 3, depth / 2], (rider) => guest(rider, body!, light!, width, depth), { period: 2.5 });
  // The host's cage.
  for (const x of [x0 + 0.4, x1 - 0.4]) {
    for (const z of [z0 + 0.4, z1 - 0.4]) kit.box(OLIVE, [x - 0.22, 1.5, z - 0.22], [x + 0.22, height - 0.5, z + 0.22]);
  }
  for (const z of [z0 + 0.4, z1 - 0.4]) casing(kit, OLIVE, [x0, height - 0.7, z - 0.35], [x1, height, z + 0.35], 0.2);
  for (const x of [x0 + 0.4, x1 - 0.4])
    casing(kit, OLIVE, [x - 0.35, height - 0.7, z0 + 0.75], [x + 0.35, height, z1 - 0.75], 0.2);
};

/** A ribbed cargo box on four stubby wheels, lamps at its nose. */
export const container: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [x0, x1, z0, z1] = [0.3, width - 0.3, 0.6, depth - 0.6];
  shadow(kit, x0, z0, x1, z1);
  kit.box(NAVY, [x0 + 0.5, 0.6, z0 + 0.3], [x1 - 0.5, 1.4, z1 - 0.3]);
  for (const x of [2, width - 2]) for (const z of [z0 + 0.1, z1]) wheel(kit, [x, 0.95, z], 0.95, 0.7, z === z1);
  casing(kit, body!, [x0, 1.4, z0], [x1, height, z1], 0.55);
  const face = front(z1);
  // Ribs, and a placard between them.
  for (const x of [1.3, 2.2, 7.3, 8.2]) plate(kit, dark(body!), face, x, 1.8, x + 0.4, height - 0.45, 0.12);
  plate(kit, SLATE, face, 3, 2, 6.8, height - 0.5, 0.14);
  code(kit, face, "67-BX", 3.3, 2.5, 1, 0.19);
  const nose = side(x1);
  for (const u of [-z1 + 0.8, -z0 - 0.8]) lamp(kit, nose, u, 2.6, 0.55);
  vents(kit, nose, -depth / 2 - 0.55, 2, 3.4, 3);
  screen(kit, top(height), 5.8, z0 + 0.7, 8.6, z1 - 0.7, light);
  casing(kit, accent!, [1.2, height - 0.1, z0 + 0.6], [4.6, height + 0.35, z1 - 0.6], 0.2);
};

/** A great lambda cast as one chunky casing, with a lamp in its head, on two little wheels. */
export const lambda: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [z0, z1] = [0.2, depth - 0.2];
  shadow(kit, 0.6, z0, width - 0.6, z1, 1);
  casing(kit, accent!, [0.3, 0.5, z0], [3.6, 1.6, z1], 0.35);
  casing(kit, accent!, [width - 3.6, 0.5, z0], [width - 0.3, 1.6, z1], 0.35);
  for (const x of [1.95, width - 1.95]) wheel(kit, [x, 0.6, z1], 0.6, 0.35, true);
  const sx = (x: number) => (x * width) / 10;
  const sy = (y: number) => 1.5 + (y * (height - 1.5)) / 9.5;
  const glyph: [number, number][] = [
    [0.3, 0],
    [3.3, 0],
    [5, 3.8],
    [6.6, 0],
    [9.7, 0],
    [5.6, 9],
    [5, 9.5],
    [1, 9.5],
    [1, 7.3],
    [3, 7.3],
    [3.6, 5.8],
  ];
  kit.slab(
    body!,
    glyph.map(([x, y]) => [sx(x), sy(y)]),
    z0 + 0.1,
    z1,
  );
  const face = front(z1);
  kit.animate("throb", face.at(sx(3), sy(8.4), 0.2), (eye) => lamp(eye, face, sx(3), sy(8.4), 0.75), { period: 2 });
  for (const [x, y] of [
    [1.7, 0.7],
    [8.2, 0.7],
    [5, 6.2],
  ] as const)
    disc(kit, light!, face, sx(x), sy(y), 0.22);
  stroke(
    kit,
    face,
    [
      [sx(5.1), sy(5.3)],
      [sx(7.4), sy(0.4)],
    ],
    0.06,
  );
  code(kit, face, "FN", sx(4.4), sy(7.6), 1);
};
