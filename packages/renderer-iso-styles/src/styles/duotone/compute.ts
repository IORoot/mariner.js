/** Server, VM, container and function: a control cabinet, a caged machine, a freight box and a robot arm. */
import type { Model } from "../../style.ts";
import { beacon, crate, ladder, plinth, rail, rod, stripes } from "./parts.ts";

export const server: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  plinth(kit, accent!, 0, 0, width, depth);
  const front = depth - 0.5;
  kit.box(body!, [0.4, 0.6, 0.4], [width - 0.4, height - 0.8, front]);
  // Blade drawers, each with a dark face and a lamp.
  const each = (height - 3) / 5;
  for (let i = 0; i < 5; i++) {
    const y = 1.3 + i * each;
    kit.box(accent!, [0.8, y, front - 0.1], [width - 0.8, y + each * 0.62, front + 0.2]);
    kit.box(body!, [1.1, y + each * 0.2, front + 0.15], [width - 2.2, y + each * 0.4, front + 0.35], { bevel: 0 });
  }
  kit.animate("blink", [0, 0, 0], (lamps) => {
    for (let i = 0; i < 5; i++)
      lamps.sphere(light!, [width - 1.4, 1.3 + i * each + each * 0.31, front + 0.2], 0.25, { surface: "glow" });
  });
  for (let z = 1.2; z < front - 1; z += 0.9)
    kit.box(accent!, [width - 0.45, 1.6, z], [width - 0.3, height - 2.4, z + 0.4], { bevel: 0 });
  // Cooling stacks on the lid.
  kit.box(accent!, [0.2, height - 0.9, 0.2], [width - 0.2, height - 0.5, front + 0.2]);
  for (const x of [1.5, width - 1.5]) {
    kit.cylinder(body!, [x, height + 0.05, 2], 0.8, 1.1);
    kit.animate(
      "spin",
      [x, height + 0.65, 2],
      (fan) => {
        fan.box(accent!, [x - 0.72, height + 0.6, 1.82], [x + 0.72, height + 0.78, 2.18]);
        fan.box(accent!, [x - 0.18, height + 0.6, 1.28], [x + 0.18, height + 0.78, 2.72]);
      },
      { period: 1.8 },
    );
  }
};

export const vm: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  plinth(kit, accent!, 0, 0, width, depth, 0.5);
  kit.box(body!, [0.5, 0.5, 0.5], [width - 0.5, 1.4, depth - 0.5]);
  stripes(kit, accent!, 0.7, 0.6, width - 0.7, 1.3, depth - 0.5, 0.5);
  // A machine inside an open frame.
  const top = height - 0.6;
  for (const x of [0.5, width - 1.3])
    for (const z of [0.5, depth - 1.3]) kit.box(body!, [x, 1.3, z], [x + 0.8, top, z + 0.8]);
  kit.box(body!, [0.3, top, 0.3], [width - 0.3, height, depth - 0.3]);
  kit.box(accent!, [1.6, height - 0.05, 1.6], [width - 1.6, height + 0.25, depth - 1.6]);
  kit.box(accent!, [1.9, 1.4, 1.9], [width - 1.9, top - 1.4, depth - 1.9]);
  kit.box(body!, [2.4, 2.2, depth - 2], [width - 2.4, top - 2.2, depth - 1.75]);
  kit.animate(
    "blink",
    [0, 0, 0],
    (lamps) => {
      for (const x of [2.9, 4, 5.1]) lamps.sphere(light!, [x, 1.9, depth - 1.85], 0.25, { surface: "glow" });
    },
    { period: 1.6 },
  );
  kit.animate(
    "spin",
    [width / 2, top - 0.9, depth / 2],
    (rotor) => {
      rotor.cylinder(body!, [width / 2, top - 0.9, depth / 2], 0.9, 1.1);
      rotor.box(
        accent!,
        [width / 2 - 1.5, top - 0.75, depth / 2 - 0.22],
        [width / 2 + 1.5, top - 0.4, depth / 2 + 0.22],
      );
    },
    { period: 3 },
  );
  rail(
    kit,
    accent!,
    [
      [width - 0.5, depth - 1.3],
      [width - 0.5, 1.3],
    ],
    1.4,
    1.6,
  );
};

export const container: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [x1, z1] = [width - 0.2, depth - 0.3];
  kit.box(accent!, [0.2, 0, 0.3], [x1, 0.5, z1]);
  kit.box(body!, [0.4, 0.5, 0.5], [x1 - 0.2, height - 0.4, z1 - 0.2]);
  for (let x = 1; x < width - 1.4; x += 1.1) {
    kit.box(body!, [x, 0.7, z1 - 0.25], [x + 0.55, height - 0.6, z1 + 0.05]);
    kit.box(body!, [x, height - 0.45, 0.8], [x + 0.55, height - 0.2, z1 - 0.6]);
  }
  for (const x of [0.2, x1 - 0.6])
    for (const z of [0.3, z1 - 0.6]) kit.box(accent!, [x, 0, z], [x + 0.6, height, z + 0.6]);
  for (const z of [0.3, z1 - 0.35]) kit.box(accent!, [0.2, height - 0.5, z], [x1, height - 0.1, z + 0.35]);
  // The doors on the end, with their lock bars.
  for (const z of [1.2, depth / 2 - 0.5, depth / 2 + 0.3, depth - 1.5])
    rod(kit, accent!, [x1 - 0.1, 0.6, z], [x1 - 0.1, height - 0.5, z], 0.12);
  kit.box(accent!, [2.1, 1.7, z1], [5.4, 3.2, z1 + 0.15]);
  kit.animate("blink", [0, 0, 0], (lamp) => lamp.sphere(light!, [4.8, 2.45, z1 + 0.15], 0.4, { surface: "glow" }), {
    period: 1.8,
  });
  ladder(kit, accent!, 6.8, z1 + 0.2, 0.2, height - 0.2);
};

/** A six-axis arm lifting a carton. */
export const lambda: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  plinth(kit, accent!, 0.2, 0.2, width - 0.2, depth - 0.2, 0.4);
  stripes(kit, body!, 0.5, 0.05, width - 0.5, 0.4, depth - 0.2, 0.45);
  const [x, z] = [2.7, depth / 2];
  kit.cylinder(body!, [x, 1.3, z], 1.35, 1.8, { top: 1.2 });
  kit.cylinder(accent!, [x, 2.4, z], 1.3, 0.5);
  kit.cylinder(body!, [x, 3.2, z], 1.2, 1.2);
  const [shoulder, elbow, wrist] = [
    [x, 3.6, z],
    [2, height - 1.2, z],
    [width - 2.4, height - 2.2, z],
  ] as const;
  const limb = (from: readonly [number, number], to: readonly [number, number], a: number, b: number) => {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const [nx, ny] = [-(to[1] - from[1]) / length, (to[0] - from[0]) / length];
    kit.slab(
      body!,
      [
        [from[0] + nx * a, from[1] + ny * a],
        [from[0] - nx * a, from[1] - ny * a],
        [to[0] - nx * b, to[1] - ny * b],
        [to[0] + nx * b, to[1] + ny * b],
      ],
      z - 0.55,
      z + 0.55,
    );
  };
  limb([shoulder[0], shoulder[1]], [elbow[0], elbow[1]], 0.95, 0.75);
  limb([elbow[0], elbow[1]], [wrist[0], wrist[1]], 0.75, 0.5);
  for (const [joint, r] of [
    [shoulder, 1.15],
    [elbow, 1.15],
    [wrist, 0.75],
  ] as const)
    kit.cylinder(accent!, joint, r, 1.6, { axis: "z" });
  kit.tube(
    accent!,
    [
      [x - 0.8, 3.8, z + 0.8],
      [0.9, height - 3, z + 0.8],
      [2.5, height - 0.6, z + 0.8],
      [6, height - 0.8, z + 0.5],
    ],
    0.16,
  );
  // The gripper and its load.
  const [gx, gy] = [wrist[0], wrist[1]];
  kit.animate(
    "bob",
    [0, 0, 0],
    (grip) => {
      grip.box(accent!, [gx - 0.3, gy - 1.8, z - 0.3], [gx + 0.3, gy, z + 0.3]);
      grip.box(body!, [gx - 1.6, gy - 2.3, z - 0.6], [gx + 1.6, gy - 1.7, z + 0.6]);
      for (const side of [-1.6, 1.25])
        grip.box(accent!, [gx + side, gy - 3.6, z - 0.4], [gx + side + 0.35, gy - 2.2, z + 0.4]);
      crate(grip, accent!, body!, [gx - 1.25, gy - 4.6, z - 1], 2.5, 2, 2);
    },
    { period: 3 },
  );
  crate(kit, accent!, body!, [width - 3.8, 0.4, z - 1], 2.6, 1.6, 2);
  kit.animate("blink", [0, 0, 0], (lamp) => beacon(lamp, accent!, light!, [x + 1.6, 0.4, depth - 0.6], 0.35), {
    period: 1.5,
  });
};
