/** Server, virtual machine, container and function. */
import type { Model } from "../../style.ts";
import {
  block,
  DARK,
  fan,
  front,
  GLASS,
  lot,
  LOT,
  mast,
  patch,
  PALE,
  right,
  roof,
  STONE,
  stroke,
  unit,
  WHITE,
  windows,
} from "./parts.ts";

/** An office tower whose storeys are the drive bays of a rack, lamps and all. */
export const server: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  lot(kit, width, depth);
  const [x0, z0, x1, z1] = [0.6, 0.8, width - 0.6, depth - 1];
  const crown = height - 1.6;
  kit.box(body!, [x0, LOT, z0], [x1, crown, z1]);
  // Door.
  patch(kit, accent!, front(z1), 1.6, LOT, 3.4, 1.5, 0.12);
  patch(kit, DARK, front(z1), 1.95, LOT, 3.05, 1.25, 0.18);
  for (let y = 1.8; y + 0.9 < crown; y += 1.1) {
    const face = front(z1);
    patch(kit, accent!, face, x0 + 0.25, y, x1 - 0.25, y + 0.75);
    for (let u = x0 + 0.5; u < x1 - 1.4; u += 0.42) patch(kit, PALE, face, u, y + 0.18, u + 0.2, y + 0.57, 0.09);
    windows(kit, right(x1), z0 + 0.3, y, z1 - 0.3, y + 0.75, { wide: 0.38, high: 0.55 });
  }
  kit.animate(
    "blink",
    [x1, crown, z1],
    (lamps) => {
      for (let y = 1.8; y + 0.9 < crown; y += 1.1)
        patch(lamps, light!, front(z1), x1 - 0.85, y + 0.22, x1 - 0.5, y + 0.55, 0.12);
    },
    { period: 1.8 },
  );
  // The crown and what is on it.
  roof(kit, WHITE, STONE, [x0, z0, x1, z1], crown);
  block(kit, light!, WHITE, [1.2, 1.5, width - 1.2, depth - 2], crown + 0.3, height - 0.3, {
    wide: 0.3,
    high: 0.4,
    lit: 0,
  });
  unit(kit, 1.6, height, 1.9, 0.9, 0.8);
  mast(kit, width - 1.7, 2, height, height + 1.4, 2.6);
  fan(kit, 2.05, height + 0.52, 2.3, 0.35);
};

/** A building inside the open white frame of a bigger one: a machine within a machine. */
export const vm: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  lot(kit, width, depth);
  const [x0, z0, x1, z1] = [0.6, 0.6, width - 0.6, depth - 0.6];
  kit.box(PALE, [x0, LOT, z0], [x1, 1, z1]);
  block(kit, body!, accent!, [1.9, 1.9, width - 1.9, depth - 1.9], 1, height - 2.4, { wide: 0.5, high: 0.65 });
  const deck = height - 2.06;
  block(kit, light!, WHITE, [2.9, 2.9, 5.1, 5.1], deck, deck + 0.9, { lit: 0 });
  // The host's frame.
  const t = 0.4;
  for (const x of [x0, x1 - t]) for (const z of [z0, z1 - t]) kit.box(WHITE, [x, 1, z], [x + t, height - t, z + t]);
  {
    const y = height - t;
    for (const z of [z0, z1 - t]) kit.box(accent!, [x0, y, z], [x1, y + t, z + t]);
    for (const x of [x0, x1 - t]) kit.box(accent!, [x, y, z0 + t], [x + t, y + t, z1 - t]);
  }
  kit.animate(
    "blink",
    [width / 2, height, depth / 2],
    (caps) => {
      for (const x of [x0, x1 - t])
        for (const z of [z0, z1 - t])
          caps.box(light!, [x - 0.1, height, z - 0.1], [x + t + 0.1, height + 0.3, z + t + 0.1]);
    },
    { period: 2.2 },
  );
  fan(kit, width / 2, deck + 1.25, depth / 2, 0.6, 2);
};

/** A shipping container on the back of its lorry. */
export const container: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  lot(kit, width, depth);
  const [z0, z1] = [0.9, depth - 0.9];
  // Chassis and wheels.
  kit.box(DARK, [0.5, 1, z0 + 0.3], [width - 0.6, 1.4, z1 - 0.3]);
  for (const x of [1.4, 2.7, 6, 8.6]) {
    for (const z of [z0 + 0.15, z1 - 0.15])
      kit.cylinder(DARK, [x, LOT + 0.58, z], 0.58, 0.45, { axis: "z", sides: 14 });
  }
  // Hubs, with a bar across to show them turning, on the back and front wheels.
  for (const x of [1.4, 8.6]) {
    kit.animate(
      "roll",
      [x, LOT + 0.58, depth / 2],
      (hubs) => {
        for (const z of [z0 + 0.15, z1 - 0.15]) {
          hubs.cylinder(STONE, [x, LOT + 0.58, z], 0.22, 0.55, { axis: "z", sides: 8 });
          hubs.box(STONE, [x - 0.45, LOT + 0.5, z - 0.28], [x + 0.45, LOT + 0.66, z + 0.28], { edges: false });
        }
      },
      { period: 1.5 },
    );
  }
  for (const x of [2.7, 6])
    for (const z of [z0 + 0.15, z1 - 0.15])
      kit.cylinder(STONE, [x, LOT + 0.58, z], 0.22, 0.55, { axis: "z", sides: 8 });
  const [roofAt, end] = [height - 0.2, 6.9];
  kit.box(body!, [0.4, 1.4, z0], [end, roofAt, z1]);
  for (let u = 0.75; u < end - 0.4; u += 0.6) {
    if (u < 2.3 || u > 4.6) patch(kit, accent!, front(z1), u, 1.7, u + 0.2, roofAt - 0.3, 0.07);
    stroke(
      kit,
      front(z0 - 0.02),
      [
        [u, 1.7],
        [u, roofAt - 0.3],
      ],
      -0.05,
    );
    kit.box(accent!, [u, roofAt, z0 + 0.25], [u + 0.2, roofAt + 0.06, z1 - 0.25], { edges: false });
  }
  // The placard and the locking bars at the end.
  patch(kit, light!, front(z1), 2.6, 2.3, 4.5, 3.7, 0.1, true);
  patch(kit, DARK, front(z1), 2.9, 2.7, 4.2, 2.9, 0.14);
  patch(kit, DARK, front(z1), 2.9, 3.1, 3.7, 3.3, 0.14);
  // The cab.
  kit.slab(
    WHITE,
    [
      [7.2, 1.2],
      [9.6, 1.2],
      [9.6, 2.7],
      [8.9, 4.2],
      [7.2, 4.2],
    ],
    z0,
    z1,
  );
  patch(kit, light!, front(z1), 7.2, 1.7, 9.6, 2.1, 0.07);
  patch(kit, GLASS, front(z1), 7.55, 2.7, 8.8, 3.75, 0.08, true);
  kit.hull(GLASS, [
    [9.57, 2.85, z0 + 0.25],
    [9.57, 2.85, z1 - 0.25],
    [9.05, 3.95, z0 + 0.25],
    [9.05, 3.95, z1 - 0.25],
    [9.45, 2.85, z0 + 0.25],
    [9.45, 2.85, z1 - 0.25],
  ]);
  for (const z of [z0 + 0.4, z1 - 0.9]) patch(kit, light!, right(9.6), z, 1.5, z + 0.5, 1.9, 0.08, true);
  kit.animate(
    "blink",
    [7.95, 4.3, 2.5],
    (beacon) => beacon.box(light!, [7.6, 4.2, 2], [8.3, 4.6, 3], { surface: "glow" }),
    { period: 1.5 },
  );
};

/** A great lambda on the hoarding over a little works. */
export const lambda: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  lot(kit, width, depth);
  const base = 2;
  block(kit, WHITE, accent!, [0.6, 0.5, width - 0.6, depth - 0.5], LOT, base, { wide: 0.35, high: 0.6 });
  const y = base + 0.34;
  const [from, to] = [1.1, depth - 1.1];
  kit.box(WHITE, [1, y + 0.4, from], [width - 1, height - 0.3, to]);
  kit.box(accent!, [0.8, height - 0.3, from - 0.15], [width - 0.8, height, to + 0.15]);
  for (const x of [1.4, width - 2]) kit.box(accent!, [x, y, from], [x + 0.6, y + 0.4, to]);
  const at = (x: number, v: number): [number, number] => [x, y + 0.9 + v * (height - y - 1.7)];
  kit.animate(
    "throb",
    [width / 2, (y + height) / 2, depth / 2],
    (mark) => {
      // The long leg, then the short one that meets it; on the front of the board and the back.
      for (const [near, far] of [
        [to, to + 0.3],
        [from - 0.3, from],
      ] as const) {
        mark.slab(
          body!,
          [at(2.3, 1), at(4.6, 1), at(5.4, 0.9), at(8.3, 0), at(6.4, 0), at(4.1, 0.75), at(3.6, 0.82), at(2.3, 0.82)],
          near,
          far,
        );
        mark.slab(body!, [at(4.1, 0.75), at(5.1, 0.45), at(3.7, 0), at(1.7, 0)], near, far);
      }
    },
    { period: 3 },
  );
};
