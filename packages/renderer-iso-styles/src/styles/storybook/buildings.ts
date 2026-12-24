/** Server, virtual machine, container and function; then the data: database, cache, bucket and queue. */
import type { Point } from "../../kit.ts";
import type { Model } from "../../style.ts";
import {
  bush,
  chimney,
  CREAM,
  darker,
  DARK,
  door,
  footing,
  gable,
  paler,
  pane,
  rock,
  shadow,
  smoke,
  STONE,
  WOOD,
} from "./parts.ts";

/** A tall town house: each storey a rack bay, with its slots and its lamp. */
export const server: Model = (kit, { body, accent, light }) => {
  shadow(kit, 0.3, 0.6, 4.3, 5.4);
  footing(kit, 0.3, 0.6, 4.5, 5.5, 0.6);
  kit.box(body!, [0.6, 0.6, 1], [4.2, 6.8, 5]);
  for (let i = 0; i < 4; i++) {
    const y = 0.75 + i * 1.5;
    kit.box(WOOD, [0.5, y + 1.3, 0.9], [4.3, y + 1.5, 5.1]);
    // A drive bay: a row of slot windows and a lamp.
    kit.box(DARK, [0.95, y + 0.2, 4.9], [3.15, y + 1.05, 5.08]);
    for (let x = 1.1; x < 3; x += 0.45)
      kit.box(STONE, [x, y + 0.32, 5.05], [x + 0.22, y + 0.93, 5.14], { edges: false });
    pane(kit, "right", 4.2, 2.2, y + 0.3, 1.6, 0.7, light!);
  }
  gable(kit, accent!, [0.6, 1, 4.2, 5], 6.8, 1.9, { ridge: "z", wall: body!, over: 0.3 });
  chimney(kit, 1.2, 1.6, 7, 8.6);
  smoke(kit, 1.55, 8.85, 1.95);
  for (const [odd, period] of [
    [0, 2.2],
    [1, 1.6],
  ] as const) {
    kit.animate(
      "blink",
      [3.7, 3, 5.1],
      (lamps) => {
        for (let i = odd; i < 4; i += 2) lamps.sphere(light!, [3.7, 1.38 + i * 1.5, 5.1], 0.27, { surface: "glow" });
      },
      { period },
    );
  }
  pane(kit, "front", 5, 2.05, 7.2, 0.7, 0.6, light!);
};

/** A cottage inside the timber frame of a bigger house. */
export const vm: Model = (kit, { body, accent, light }) => {
  shadow(kit, 0.5, 0.5, 7, 7.2);
  footing(kit, 0.2, 0.2, 7.6, 7.6, 0.5);
  const posts = [
    [0.35, 0.35],
    [6.85, 0.35],
    [6.85, 6.85],
    [0.35, 6.85],
  ] as const;
  for (const [x, z] of posts) kit.box(WOOD, [x, 0.5, z], [x + 0.55, 6.4, z + 0.55]);
  for (const z of [0.35, 6.85]) kit.box(WOOD, [0.35, 6.1, z], [7.4, 6.5, z + 0.55]);
  for (const x of [0.35, 6.85]) kit.box(WOOD, [x, 6.1, 0.9], [x + 0.55, 6.5, 6.85]);
  // The host's ghost of a roof, in rafters.
  for (const z of [0.6, 7.1])
    kit.tube(
      WOOD,
      [
        [0.6, 6.4, z],
        [3.9, 7.8, z],
        [7.1, 6.4, z],
      ],
      0.2,
    );
  kit.tube(
    WOOD,
    [
      [3.9, 7.8, 0.6],
      [3.9, 7.8, 7.1],
    ],
    0.2,
  );
  kit.box(body!, [1.8, 0.5, 1.9], [5.9, 3.6, 5.8]);
  gable(kit, accent!, [1.8, 1.9, 5.9, 5.8], 3.6, 1.8, { wall: body!, over: 0.3 });
  door(kit, 2.4, 5.8, 0.5, 1.2, 2.2);
  pane(kit, "front", 5.8, 4.3, 1.7, 0.95, 1, light!);
  pane(kit, "right", 5.9, 3.1, 1.7, 1.4, 1, light!);
  chimney(kit, 2.3, 2.6, 4.2, 5.9);
  smoke(kit, 2.65, 6.15, 2.95);
  bush(kit, 6.4, 0.5, 6.3, 0.45);
};

/** A shipping container, painted like a railway van, on two sleepers. */
export const container: Model = (kit, { body, accent, light }) => {
  shadow(kit, 0.4, 0.4, 9, 4.5);
  for (const x of [1, 7.8]) kit.box(WOOD, [x, 0, 0.2], [x + 1.1, 0.6, 4.8]);
  kit.box(body!, [0.5, 0.6, 0.5], [9.3, 4.1, 4.3]);
  for (let x = 1; x < 8.8; x += 0.75) kit.box(darker(body!, 0.12), [x, 0.95, 4.28], [x + 0.35, 3.75, 4.45]);
  for (let x = 1; x < 8.8; x += 0.75) kit.box(paler(body!, 0.15), [x, 4.08, 0.8], [x + 0.35, 4.22, 4]);
  for (const x of [0.35, 9]) for (const z of [0.35, 4.05]) kit.box(accent!, [x, 0.55, z], [x + 0.45, 4.35, z + 0.45]);
  for (const y of [0.55, 3.95]) {
    kit.box(accent!, [0.5, y, 4.2], [9.3, y + 0.35, 4.5]);
    kit.box(accent!, [9.15, y, 0.5], [9.45, y + 0.35, 4.3]);
    kit.box(accent!, [0.5, y, 0.3], [9.3, y + 0.35, 0.6]);
  }
  kit.box(CREAM, [3.4, 1.7, 4.3], [6.6, 3, 4.55]);
  for (const y of [2, 2.35, 2.7])
    kit.line([
      [3.7, y, 4.57],
      [y > 2.5 ? 5.4 : 6.2, y, 4.57],
    ]);
  // Doors with their locking bars.
  kit.line([
    [9.32, 0.9, 2.4],
    [9.32, 4, 2.4],
  ]);
  for (const z of [1.3, 2, 2.8, 3.5])
    kit.tube(
      DARK,
      [
        [9.45, 0.9, z],
        [9.45, 4, z],
      ],
      0.07,
    );
  kit.animate(
    "blink",
    [9.45, 2.25, 2.4],
    (latches) => {
      for (const z of [1.45, 2.65]) latches.box(light!, [9.3, 2.1, z], [9.6, 2.4, z + 0.7], { surface: "glow" });
    },
    { period: 2.5 },
  );
};

/** A great lambda of painted timber, standing on a stone plinth with a lamp. */
export const lambda: Model = (kit, { body, accent, light }) => {
  shadow(kit, 0.6, 0.6, 8.8, 2.3);
  footing(kit, 0.2, 0.1, 9.7, 2.9, 0.8);
  kit.slab(
    body!,
    [
      [0.6, 0.8],
      [2.9, 0.8],
      [4.6, 5.3],
      [6.8, 0.8],
      [9.3, 0.8],
      [9.3, 2.2],
      [8.3, 2.2],
      [5, 9.4],
      [4.3, 10.3],
      [1.5, 10.3],
      [1.5, 8.8],
      [3.1, 8.8],
      [3.6, 7.8],
    ],
    0.7,
    2.3,
  );
  for (const [from, to] of [
    [
      [1.3, 1.5],
      [3.9, 7.3],
    ],
    [
      [2.2, 9.6],
      [4.2, 9.6],
    ],
    [
      [4.6, 8.3],
      [8.2, 1.4],
    ],
  ] as const) {
    kit.line([
      [from[0], from[1], 2.32],
      [to[0], to[1], 2.32],
    ]);
  }
  kit.animate(
    "blink",
    [5, 5, 2.35],
    (studs) => {
      for (const [x, y] of [
        [1.9, 1.5],
        [4.4, 7.4],
        [8, 1.5],
        [2.2, 9.5],
      ] as const)
        studs.sphere(accent!, [x, y, 2.35], 0.22);
    },
    { period: 3 },
  );
  kit.tube(
    DARK,
    [
      [2.2, 8.8, 1.6],
      [2.2, 8, 1.6],
    ],
    0.05,
  );
  kit.animate(
    "throb",
    [2.2, 7.55, 1.6],
    (lantern) => lantern.cylinder(light!, [2.2, 7.55, 1.6], 0.5, 0.8, { sides: 6, surface: "glow" }),
    { period: 1.5 },
  );
  kit.cylinder(accent!, [2.2, 8.1, 1.6], 0.6, 0.35, { sides: 6, top: 0.05 });
  bush(kit, 5, 0.8, 1.9, 0.5);
};

/** A round stone storehouse: three drums stacked, each with its band. */
export const database: Model = (kit, { body, accent, light }) => {
  shadow(kit, 1, 0.9, 6.2, 6.2);
  kit.cylinder(STONE, [3.5, 0.25, 3.5], 3.4, 0.5);
  for (let i = 0; i < 3; i++) {
    const y = 0.5 + i * 2.55;
    kit.cylinder(body!, [3.5, y + 1.05, 3.5], 2.85, 2.1);
    kit.cylinder(accent!, [3.5, y + 2.3, 3.5], 3.15, 0.45);
    // Stonework and a lamp, facing the viewer.
    for (let k = 0; k < 7; k++) {
      const a = -0.5 + k * 0.42 + (i % 2) * 0.2;
      const [x, z] = [3.5 + Math.sin(a) * 2.87, 3.5 + Math.cos(a) * 2.87];
      kit.line([
        [x, y + 0.15, z],
        [x, y + 0.85, z],
      ]);
    }
  }
  for (const [drums, period] of [
    [[0, 2], 2.4],
    [[1], 1.7],
  ] as const) {
    kit.animate(
      "blink",
      [3.5, 4, 3.5],
      (lamps) => {
        for (const i of drums)
          for (const a of [0.45, 1.1])
            lamps.sphere(light!, [3.5 + Math.sin(a) * 2.85, 1.85 + i * 2.55, 3.5 + Math.cos(a) * 2.85], 0.24, {
              surface: "glow",
            });
      },
      { period },
    );
  }
  kit.cylinder(paler(body!, 0.35), [3.5, 8.25, 3.5], 2.3, 0.3);
  kit.cylinder(accent!, [3.5, 8.65, 3.5], 0.5, 0.5);
};

/** A thatched store with a great lightning bolt standing over it: the same data, but fast. */
export const cache: Model = (kit, { body, accent, light }, _theme, { height }) => {
  shadow(kit, 1, 0.8, 10.6, 5.2);
  footing(kit, 0.4, 0.3, 11.6, 5.7, 0.5);
  kit.box(body!, [1.2, 0.5, 1], [10.6, 2.8, 4.9]);
  gable(kit, accent!, [1.2, 1, 10.6, 4.9], 2.8, 1.6, { wall: body!, over: 0.4 });
  for (const x of [2, 8.4]) pane(kit, "front", 4.9, x, 1.3, 1.1, 0.9, light!);
  door(kit, 5.2, 4.9, 0.5, 1.4, 2);
  const at = (x: number, y: number): [number, number] => [x, 4.6 + y * ((height - 4.6) / 6)];
  kit.animate(
    "throb",
    [6.2, at(0, 3)[1], 3],
    (bolt) =>
      bolt.slab(
        light!,
        [at(5.9, 6), at(8.8, 6), at(6.9, 3.6), at(8.6, 3.6), at(4.3, -0.2), at(5.4, 2.6), at(3.7, 2.6)],
        2.6,
        3.4,
        { surface: "glow" },
      ),
    { period: 2 },
  );
};

/** A wooden pail with iron hoops, full of water. */
export const bucket: Model = (kit, { body, accent, light }, _theme, { height }) => {
  shadow(kit, 2, 1.5, 8.4, 8);
  const top = height - 3;
  const radius = (y: number) => 3 + (y / top) * 1.4;
  kit.lathe(
    body!,
    [5, 0, 5],
    [
      [0, 0],
      [radius(0), 0],
      [radius(top), top],
      [radius(top) - 0.4, top],
      [radius(top) - 0.6, top - 1],
      [0, top - 1],
    ],
    { sides: 20 },
  );
  for (let k = 0; k < 20; k++) {
    const a = (k / 20) * Math.PI * 2;
    kit.line([
      [5 + Math.sin(a) * 3.02, 0, 5 + Math.cos(a) * 3.02],
      [5 + Math.sin(a) * 4.42, top, 5 + Math.cos(a) * 4.42],
    ]);
  }
  for (const y of [1, top - 1.2])
    kit.lathe(
      accent!,
      [5, y, 5],
      [
        [radius(y) + 0.02, 0],
        [radius(y) + 0.22, 0],
        [radius(y + 0.6) + 0.22, 0.6],
        [radius(y + 0.6) + 0.02, 0.6],
      ],
      { sides: 20 },
    );
  kit.cylinder(light!, [5, top - 0.6, 5], radius(top) - 0.5, 0.2, { surface: "glow" });
  kit.animate(
    "throb",
    [5, top - 0.45, 5],
    (ripples) => {
      ripples.torus(paler(light!, 0.6), [5.8, top - 0.45, 4.6], 1.2, 0.09);
      ripples.torus(paler(light!, 0.6), [3.6, top - 0.45, 6], 0.6, 0.07);
    },
    { period: 3 },
  );
  const arc = Array.from({ length: 9 }, (_, i): Point => {
    const a = (i / 8) * Math.PI;
    return [5 - Math.cos(a) * 4.45, top - 0.3 + Math.sin(a) * 3, 5];
  });
  kit.tube(DARK, arc, 0.18);
  kit.cylinder(WOOD, [5, top + 2.7, 5], 0.4, 2, { axis: "x" });
};

/** Carts of parcels waiting their turn on a little railway. */
export const queue: Model = (kit, { body, accent, light }) => {
  shadow(kit, 0.4, 0.8, 13, 4.3);
  kit.box("#a8957a", [0, 0, 0.3], [14, 0.2, 4.7]);
  for (let x = 0.3; x < 13.5; x += 1.15) kit.box(WOOD, [x, 0.2, 0.6], [x + 0.5, 0.4, 4.4]);
  for (const z of [1.1, 3.7]) kit.box(DARK, [0, 0.4, z], [14, 0.6, z + 0.2]);
  [0.5, 5.1, 9.7].forEach((x, _i) => {
    for (const wx of [x + 0.8, x + 3]) {
      for (const z of [1, 4]) kit.cylinder(DARK, [wx, 1.05, z], 0.5, 0.3, { axis: "z", sides: 14 });
      kit.cylinder(STONE, [wx, 1.05, 4.18], 0.18, 0.1, { axis: "z", sides: 8 });
    }
    kit.box(accent!, [x, 1.2, 0.8], [x + 3.8, 2.3, 4.2]);
    kit.line([
      [x, 1.75, 4.22],
      [x + 3.8, 1.75, 4.22],
    ]);
  });
  // Parcels passed along from cart to cart.
  kit.animate(
    "slide",
    [0, 0, 0],
    (parcels) => {
      for (const x of [0.5, 5.1]) {
        parcels.box(body!, [x + 0.45, 2.3, 1.2], [x + 3.35, 4.2, 3.8]);
        parcels.box(light!, [x + 1.65, 2.3, 1.18], [x + 2.15, 4.24, 3.82]);
      }
    },
    { period: 4, by: [4.6, 0, 0] },
  );
  kit.tube(
    DARK,
    [
      [4.3, 1.6, 2.5],
      [5.1, 1.6, 2.5],
    ],
    0.12,
  );
  kit.tube(
    DARK,
    [
      [8.9, 1.6, 2.5],
      [9.7, 1.6, 2.5],
    ],
    0.12,
  );
  rock(kit, 4.7, 0.2, 4.2, 0.25);
};
