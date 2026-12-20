/** Server, virtual machine, container and function. */
import type { Model } from "../../style.ts";
import {
  bricks,
  DARK,
  door,
  frame,
  front,
  left,
  paints,
  panel,
  planks,
  plinth,
  right,
  roof,
  stipple,
  stroke,
  top,
  walls,
  window,
  back,
} from "./draw.ts";

/** A tower house whose storeys are the drive bays of a rack. */
export const server: Model = (kit, { body, accent, light }, theme) => {
  const paint = paints(theme);
  plinth(kit, paint, 0, 0, 5, 6);
  kit.box(paint.wash(body!), [0.55, 0.9, 0.7], [4.45, 7.1, 5]);
  for (const [face, from, to] of walls([0.55, 0.9, 0.7], [4.45, 7.1, 5])) bricks(kit, face, from, 0.9, to, 7.1, 0.16);
  const face = front(5);
  // Four bays, each a drawer with slots, a pull and its lamp.
  for (let i = 0; i < 4; i++) {
    const v = 1.3 + i * 1.42;
    panel(kit, paint.paper, face, 0.8, v, 4.2, v + 1.12, 0.3);
    const drawer = front(5.3);
    for (let k = 0; k < 5; k++) panel(kit, DARK, drawer, 1.05 + k * 0.38, v + 0.2, 1.25 + k * 0.38, v + 0.92, 0.04);
    stroke(kit, drawer, [
      [3.05, v + 0.3],
      [3.05, v + 0.55],
      [3.55, v + 0.55],
      [3.55, v + 0.3],
    ]);
  }
  for (const odd of [0, 1]) {
    kit.animate(
      "blink",
      [3.82, 4, 5.4],
      (lamps) => {
        for (let i = odd; i < 4; i += 2)
          lamps.sphere(paint.deep(light!), [3.82, 2.05 + i * 1.42, 5.4], 0.24, { surface: "glow" });
      },
      { period: odd ? 2.8 : 1.8 },
    );
  }
  // Vents, a hatch and a pipe up the side.
  const side = right(4.45);
  for (let i = 0; i < 6; i++) panel(kit, DARK, side, 2.4, 1.7 + i * 0.4, 4.3, 1.9 + i * 0.4, 0.06);
  window(kit, side, 3.3, 5, 1, 1.3, true);
  kit.tube(
    paint.wood,
    [
      [4.7, 0.9, 1.3],
      [4.7, 6.4, 1.3],
      [4.45, 6.9, 1.6],
    ],
    0.16,
  );
  for (const y of [2, 3.6, 5.2]) kit.torus(DARK, [4.7, y, 1.3], 0.2, 0.06);
  // Cornice, roof and chimney.
  kit.box(paint.stone, [0.3, 7.1, 0.45], [4.7, 7.45, 5.25]);
  for (let x = 0.7; x < 4.5; x += 0.55) panel(kit, DARK, front(5.25), x, 7.1, x + 0.2, 7.28, 0.04);
  kit.box(paint.stone, [3.4, 7.4, 1.2], [4.1, 9.4, 1.9]);
  kit.box(paint.stone, [3.28, 9.4, 1.08], [4.22, 9.65, 2.02]);
  roof(kit, paint.deep(accent!), [0.3, 0.45, 4.7, 5.25], 7.45, 2);
  window(kit, front(5.25), 2.5, 7.75, 0.6, 0.85, true);
};

/** A house inside the timber frame of a bigger one. */
export const vm: Model = (kit, { body, accent, light }, theme) => {
  const paint = paints(theme);
  plinth(kit, paint, 0, 0, 8, 8);
  // The frame, which is the host.
  const posts = [
    [0.4, 0.4],
    [7, 0.4],
    [7, 7],
    [0.4, 7],
  ] as const;
  for (const [x, z] of posts) {
    kit.box(paint.wood, [x, 0.9, z], [x + 0.6, 7.4, z + 0.6]);
    stroke(kit, front(z + 0.6), [
      [x + 0.3, 1.2],
      [x + 0.25, 3.5],
    ]);
    stroke(kit, right(x + 0.6), [
      [z + 0.3, 3],
      [z + 0.35, 6],
    ]);
  }
  for (const z of [0.4, 7]) kit.box(paint.wood, [0.2, 7.4, z], [7.8, 7.95, z + 0.6]);
  for (const x of [0.4, 7]) kit.box(paint.wood, [x, 7.4, 1], [x + 0.6, 7.95, 7]);
  for (const x of [0.7, 7.3]) {
    kit.tube(
      paint.wood,
      [
        [x, 6, 0.9],
        [x, 7.4, 2.3],
      ],
      0.17,
    );
    kit.tube(
      paint.wood,
      [
        [x, 6, 7.1],
        [x, 7.4, 5.7],
      ],
      0.17,
    );
  }
  for (const [x, z] of posts) kit.sphere(DARK, [x + 0.3, 8, z + 0.3], 0.22);

  // The guest.
  kit.box(paint.wash(body!), [2, 0.9, 2], [6, 4.4, 6]);
  for (const [face, from, to] of walls([2, 0.9, 2], [6, 4.4, 6])) bricks(kit, face, from, 0.9, to, 4.4, 0.25);
  door(kit, paint, front(6), 3.2, 0.9, 1.2, 2.3);
  window(kit, front(6), 5, 2.2, 0.9, 1.1);
  window(kit, right(6), 3.2, 2.2, 0.8, 1.1);
  window(kit, right(6), 4.9, 2.2, 0.8, 1.1);
  roof(kit, paint.deep(accent!), [1.6, 1.6, 6.4, 6.4], 4.4, 2.3);
  kit.animate(
    "throb",
    [4, 5.4, 6.45],
    (lamp) => lamp.cylinder(paint.deep(light!), [4, 5.4, 6.45], 0.45, 0.2, { axis: "z", surface: "glow" }),
    { period: 2.5 },
  );
};

/** A shipping container: corrugated sides and doors with their locking bars. */
export const container: Model = (kit, { body, accent, light }, theme) => {
  const paint = paints(theme);
  plinth(kit, paint, 0, 0, 10, 5, 0.6);
  const skin = paint.wash(body!);
  kit.box(skin, [0.5, 0.8, 0.5], [9.5, 4.4, 4.5]);
  for (const x of [0.3, 9.2]) {
    for (const z of [0.3, 4.2]) {
      kit.box(paint.deep(accent!), [x, 0.6, z], [x + 0.5, 4.65, z + 0.5]);
      for (const y of [0.85, 4.35]) frame(kit, front(z + 0.5), x + 0.12, y - 0.1, x + 0.38, y + 0.1);
    }
  }
  for (const y of [0.65, 4.35]) {
    for (const z of [0.35, 4.35]) kit.box(paint.deep(accent!), [0.6, y, z], [9.4, y + 0.3, z + 0.3]);
    for (const x of [0.35, 9.35]) kit.box(paint.deep(accent!), [x, y, 0.6], [x + 0.3, y + 0.3, 4.4]);
  }
  for (let x = 1.1; x < 9; x += 0.85) {
    for (const z of [0.3, 4.5]) kit.box(skin, [x, 1, z], [x + 0.42, 4.3, z + 0.2]);
    stroke(kit, top(4.4), [
      [x, 0.8],
      [x, 4.2],
    ]);
    stroke(kit, top(4.4), [
      [x + 0.3, 0.8],
      [x + 0.3, 4.2],
    ]);
  }
  // A placard, with its stencilled number.
  panel(kit, paint.paper, front(4.7), 3.2, 2.1, 6.8, 3.6, 0.15);
  const sign = front(4.85);
  frame(kit, sign, 3.35, 2.25, 6.65, 3.45);
  for (let i = 0; i < 6; i++) frame(kit, sign, 3.6 + i * 0.48, 2.85, 3.9 + i * 0.48, 3.25);
  stroke(kit, sign, [
    [3.6, 2.55],
    [5.9, 2.55],
  ]);
  // The doors.
  const end = right(9.5);
  stroke(kit, end, [
    [2.5, 1],
    [2.5, 4.3],
  ]);
  for (const u of [1.3, 2.1, 2.9, 3.7]) {
    kit.tube(
      DARK,
      [
        [9.68, 1, u],
        [9.68, 4.3, u],
      ],
      0.07,
    );
    panel(kit, DARK, end, u - 0.3, 2.2, u + 0.1, 2.4, 0.3);
  }
  stipple(kit, end, 0.8, 1, 4.2, 1.8, 14);
  kit.animate(
    "blink",
    [8.4, 4.7, 3.8],
    (beacon) => beacon.sphere(paint.deep(light!), [8.4, 4.7, 3.8], 0.35, { surface: "glow" }),
    { period: 1.5 },
  );
  panel(kit, paint.wood, top(4.4), 1.5, 1.4, 3.3, 3.6, 0.15);
  planks(kit, top(4.55), 1.5, 1.4, 3.3, 3.6, 0.45);
};

/** A great stone lambda with a workshop's lamp at its head. */
export const lambda: Model = (kit, { body, accent, light }, theme) => {
  const paint = paints(theme);
  plinth(kit, paint, 0, 0, 10, 3);
  const stone = paint.wash(body!);
  kit.slab(
    stone,
    [
      [0.3, 0.9],
      [2.8, 0.9],
      [4.6, 5.4],
      [6.9, 0.9],
      [9.6, 0.9],
      [9.6, 2.2],
      [8.5, 2.2],
      [5, 9.4],
      [4.3, 10.4],
      [1.4, 10.4],
      [1.4, 8.8],
      [3, 8.8],
      [3.5, 7.8],
    ],
    0.5,
    2.5,
  );
  // Courses across each leg, only as far as the stone goes.
  const face = front(2.5);
  const long = (v: number) =>
    v < 5.4 ? [8.5 - (v - 2.2) * 0.486 - 1.2, 8.5 - (v - 2.2) * 0.486] : [3.5 + (9.4 - v) * 0.3, 5 + (9.4 - v) * 0.486];
  for (let v = 1.6; v < 9.4; v += 0.75) {
    const [from, to] = long(v);
    stroke(kit, face, [
      [from! + 0.1, v],
      [to! - 0.1, v],
    ]);
    const joint = from! + (to! - from!) * (v % 1.5 > 0.7 ? 0.35 : 0.65);
    stroke(kit, face, [
      [joint, v],
      [joint - 0.1, v + 0.65],
    ]);
    if (v < 5) {
      const u = 0.3 + (v - 0.9) * 0.4;
      stroke(kit, face, [
        [u + 0.1, v],
        [u + 2.3, v],
      ]);
      stroke(kit, face, [
        [u + 1.1, v],
        [u + 1.2, v + 0.65],
      ]);
    }
  }
  stipple(kit, face, 2, 9, 4.3, 10.2, 8);
  window(kit, face, 4.7, 6.3, 0.7, 1.2, true);
  // Iron bands, and a lantern hung from the top stroke.
  for (const [x0, x1, y] of [
    [0.5, 3.3, 1.7],
    [7, 9.4, 1.7],
  ] as const) {
    kit.box(paint.deep(accent!), [x0, y, 0.35], [x1, y + 0.3, 2.65]);
    for (let x = x0 + 0.25; x < x1; x += 0.6) kit.sphere(DARK, [x, y + 0.15, 2.72], 0.09);
  }
  kit.tube(
    DARK,
    [
      [2, 8.8, 2],
      [2, 7.9, 2],
    ],
    0.05,
  );
  kit.animate(
    "throb",
    [2, 7.4, 2],
    (lantern) => lantern.cylinder(paint.deep(light!), [2, 7.4, 2], 0.47, 0.8, { sides: 6, surface: "glow" }),
    { period: 1.8 },
  );
  kit.cylinder(DARK, [2, 7.95, 2], 0.6, 0.3, { sides: 6, top: 0.1 });
  kit.cylinder(DARK, [2, 6.95, 2], 0.3, 0.15, { sides: 6 });
  for (const f of [left(1.4), back(0.5), right(9.6)]) stipple(kit, f, 0.6, 1, 2.4, 2, 6);
};
