/** Load balancer, firewall, router, switch, gateway, DNS, CDN and cloud. */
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
  LEAF,
  paler,
  pane,
  shadow,
  STONE,
  WOOD,
} from "./parts.ts";

/** A signal tower sending three paths to three huts. */
export const loadBalancer: Model = (kit, { body, accent, light }) => {
  footing(kit, 0, 0, 14, 11, 0.4, "#9aa85c");
  const path = "#e8d6a8";
  kit.box(path, [3.5, 0.4, 5], [8, 0.5, 6], { edges: false });
  kit.box(path, [7, 0.4, 1.3], [8, 0.5, 9.7], { edges: false });
  for (const z of [1.3, 5, 8.7]) kit.box(path, [8, 0.4, z], [11, 0.5, z + 1], { edges: false });
  for (const z of [5.02, 5.98])
    kit.line([
      [3.5, 0.51, z],
      [7, 0.51, z],
    ]);
  // The tower.
  kit.box(body!, [0.8, 0.4, 3.9], [3.8, 4.2, 7.1]);
  door(kit, 1.7, 7.1, 0.4, 1.2, 1.9);
  pane(kit, "right", 3.8, 4.8, 2.6, 1.4, 0.9, light!);
  kit.cylinder(accent!, [2.3, 5.1, 5.5], 2.4, 1.8, { sides: 4, top: 0 });
  kit.animate("blink", [2.3, 6, 5.5], (lamp) => lamp.sphere(light!, [2.3, 6, 5.5], 0.4, { surface: "glow" }), {
    period: 2,
  });
  // Its three huts.
  for (const z of [0.4, 4.1, 7.8]) {
    shadow(kit, 10.6, z + 0.2, 13, z + 2.6, 0.45);
    kit.box(body!, [10.8, 0.4, z + 0.3], [13.2, 2.2, z + 2.5]);
    gable(kit, accent!, [10.8, z + 0.3, 13.2, z + 2.5], 2.2, 1.2, { wall: body!, over: 0.25 });
    pane(kit, "front", z + 2.5, 11.6, 1, 0.8, 0.7, light!);
  }
  // An arrowhead on the path to each, nudging along it.
  kit.animate(
    "slide",
    [0, 0, 0],
    (arrows) => {
      for (const z of [0.4, 4.1, 7.8])
        arrows.prism(
          accent!,
          [
            [8.4, z + 0.6],
            [9.6, z + 1.4],
            [8.4, z + 2.2],
          ],
          0.45,
          0.65,
        );
    },
    { period: 1.5, by: [1, 0, 0] },
  );
};

/** A brick wall with battlements and a brazier alight at each end. */
export const firewall: Model = (kit, { body, accent, light }) => {
  shadow(kit, 0.6, 0.3, 10, 2.4);
  footing(kit, 0, 0.2, 11, 2.8, 0.4);
  kit.box(body!, [1.2, 0.4, 0.7], [9.8, 5.6, 2.3]);
  for (let y = 1, row = 0; y < 5.6; y += 0.65, row++) {
    kit.line([
      [1.2, y, 2.32],
      [9.8, y, 2.32],
    ]);
    for (let x = 2 + (row % 2) * 0.7; x < 9.5; x += 1.4)
      kit.line([
        [x, y - 0.6, 2.32],
        [x, y, 2.32],
      ]);
  }
  for (let x = 2.3; x < 8.6; x += 1.6) kit.box(accent!, [x, 5.6, 0.6], [x + 0.9, 6.6, 2.4]);
  for (const x of [0.1, 8.9]) {
    kit.box(accent!, [x, 0.4, 0.3], [x + 2, 6.8, 2.7]);
    for (let y = 1.3; y < 6.5; y += 1.1)
      kit.line([
        [x, y, 2.72],
        [x + 2, y, 2.72],
        [x + 2.02, y, 0.3],
      ]);
    kit.cylinder(DARK, [x + 1, 7, 1.5], 0.55, 0.4, { top: 0.8, sides: 8 });
    kit.animate(
      "throb",
      [x + 1, 6.6, 1.5],
      (flame) => {
        flame.cylinder(light!, [x + 1, 8, 1.5], 0.65, 1.7, { sides: 7, top: 0, surface: "glow" });
        flame.cylinder("#f08a30", [x + 1.3, 7.65, 1.8], 0.35, 1, { sides: 6, top: 0, surface: "glow" });
      },
      { period: x < 5 ? 1.5 : 1.9 },
    );
  }
  door(kit, 4.6, 2.3, 0.4, 1.8, 2.8, DARK);
};

/** A wireless router: a long low cabin with two masts and a row of lamps. */
export const router: Model = (kit, { body, accent, light }) => {
  shadow(kit, 0.5, 0.6, 9, 5);
  footing(kit, 0.1, 0.3, 9.7, 5.6, 0.4);
  kit.box(body!, [0.5, 0.4, 0.8], [9.2, 3, 4.9]);
  kit.box(accent!, [0.2, 3, 0.5], [9.5, 3.5, 5.2]);
  kit.box(darker(accent!, 0.15), [0.9, 3.5, 1.1], [8.8, 3.75, 4.6]);
  for (const x of [1.3, 2.9, 4.5, 6.1, 7.7]) {
    kit.cylinder(DARK, [x, 1.7, 4.92], 0.45, 0.1, { axis: "z", sides: 12 });
  }
  kit.animate(
    "blink",
    [4.5, 1.7, 5.02],
    (lamps) => {
      for (const x of [1.3, 2.9, 4.5, 6.1, 7.7]) lamps.sphere(light!, [x, 1.7, 5.02], 0.28, { surface: "glow" });
    },
    { period: 1.6 },
  );
  pane(kit, "right", 9.2, 2, 1.2, 1.7, 1, light!);
  for (const x of [1.6, 8]) {
    kit.cylinder(WOOD, [x, 6, 2], 0.22, 4.6, { sides: 8 });
    kit.sphere("#c8503c", [x, 8.5, 2], 0.45);
  }
  // The signal going out.
  kit.animate(
    "blink",
    [4.8, 8.5, 2],
    (signal) => {
      for (const x of [1.6, 8]) {
        for (const r of [0.9, 1.4]) {
          for (const way of [-1, 1]) {
            signal.tube(
              light!,
              [-0.6, 0, 0.6].map((a): Point => [x + way * Math.cos(a) * r, 8.5 + Math.sin(a) * r, 2]),
              0.09,
              { surface: "glow" },
            );
          }
        }
      }
    },
    { period: 2.5 },
  );
};

/** A long stable with a row of arched stalls, one to a port, each with its lamp. */
export const networkSwitch: Model = (kit, { body, accent, light }) => {
  shadow(kit, 0.6, 0.8, 13, 5);
  footing(kit, 0.1, 0.4, 13.8, 5.7, 0.3);
  kit.box(body!, [0.5, 0.3, 1], [13.3, 2.7, 5]);
  gable(kit, accent!, [0.5, 1, 13.3, 5], 2.7, 1.15, { wall: body!, over: 0.3 });
  for (let i = 0; i < 7; i++) {
    const x = 0.95 + i * 1.75;
    door(kit, x, 5, 0.3, 1, 1.5, DARK);
  }
  for (const [odd, period] of [
    [0, 1.8],
    [1, 2.6],
  ] as const) {
    kit.animate(
      "blink",
      [7, 2.25, 5.15],
      (lamps) => {
        for (let i = odd; i < 7; i += 2) lamps.sphere(light!, [1.45 + i * 1.75, 2.25, 5.15], 0.22, { surface: "glow" });
      },
      { period },
    );
  }
  pane(kit, "right", 13.3, 2.2, 1, 1.6, 0.9, light!);
};

/** A stone gatehouse with an arrow going through its arch. */
export const gateway: Model = (kit, { body, accent, light }) => {
  shadow(kit, 0.6, 0.5, 9, 3.4);
  for (const x of [0.2, 6.9]) {
    kit.box(body!, [x, 0, 0.3], [x + 2.9, 6.4, 3.7]);
    pane(kit, "front", 3.7, x + 1.1, 3.8, 0.7, 1, light!);
    for (let y = 1; y < 6; y += 1)
      kit.line([
        [x, y, 3.72],
        [x + (y > 3.5 && y < 5 ? 0.8 : 2.9), y, 3.72],
      ]);
    kit.cylinder(accent!, [x + 1.45, 8.1, 2], 2.2, 3.4, { sides: 4, top: 0 });
  }
  const arch = Array.from({ length: 9 }, (_, i): [number, number] => [
    5 - Math.cos((i * Math.PI) / 8) * 1.9,
    4 + Math.sin((i * Math.PI) / 8) * 1.9,
  ]);
  kit.slab(body!, [[3.1, 6.8], [3.1, 4], ...arch, [6.9, 4], [6.9, 6.8]], 0.7, 3.3);
  kit.line(arch.map(([x, y]) => [x, y + 0.35, 3.32]));
  kit.box(darker(body!, 0.2), [3, 6.8, 0.6], [7, 7.3, 3.4]);
  kit.box("#d8c49a", [3.1, 0, 0], [6.9, 0.15, 4]);
  kit.animate(
    "slide",
    [0, 0, 0],
    (arrow) => {
      arrow.box(light!, [2.7, 2, 3.3], [4.9, 2.8, 3.9], { surface: "glow" });
      arrow.slab(
        light!,
        [
          [4.7, 1.3],
          [6.5, 2.4],
          [4.7, 3.5],
        ],
        3.3,
        3.9,
        { surface: "glow" },
      );
    },
    { period: 2.5, by: [1.2, 0, 0] },
  );
};

/** A signpost with boards pointing both ways, under its own little roof. */
export const dns: Model = (kit, { body, accent, light }) => {
  shadow(kit, 2.6, 0.5, 6.8, 2.4);
  footing(kit, 2.5, 0.1, 7.5, 2.9, 0.7);
  kit.box(WOOD, [4.5, 0.7, 0.9], [5.5, 10.4, 1.9]);
  const board = (y: number, way: 1 | -1, colour: string) => {
    const x = (at: number) => 5 + at * way;
    kit.slab(
      colour,
      [
        [x(-2.8), y],
        [x(3.2), y],
        [x(4.8), y + 1.1],
        [x(3.2), y + 2.2],
        [x(-2.8), y + 2.2],
      ],
      1.8,
      2.3,
    );
    for (const [v, to] of [
      [0.75, 2.6],
      [1.45, 1.4],
    ] as const)
      kit.tube(
        DARK,
        [
          [x(-2), y + v, 2.34],
          [x(to), y + v, 2.34],
        ],
        0.1,
      );
    kit.animate(
      "blink",
      [x(-2.4), y + 1.1, 2.35],
      (lamp) => lamp.sphere(light!, [x(-2.4), y + 1.1, 2.35], 0.3, { surface: "glow" }),
      { period: way > 0 ? 2 : 2.6 },
    );
  };
  board(7.4, 1, body!);
  board(4.6, -1, paler(body!, 0.25));
  kit.cylinder(accent!, [5, 11.2, 1.4], 1.5, 1.6, { sides: 4, top: 0 });
  bush(kit, 3.3, 0.6, 2, 0.6);
  // A weathercock on the point of the roof.
  kit.animate(
    "spin",
    [5, 12.4, 1.4],
    (vane) => {
      vane.box(DARK, [3.8, 12.3, 1.34], [6.2, 12.5, 1.46]);
      vane.slab(
        accent!,
        [
          [5.9, 11.95],
          [6.7, 12.4],
          [5.9, 12.85],
        ],
        1.34,
        1.46,
      );
      vane.box(accent!, [3.5, 12.1, 1.34], [4.1, 12.8, 1.46]);
    },
    { period: 6 },
  );
};

/** A globe on a pillar, sending the same thing to a house at every corner. */
export const cdn: Model = (kit, { body, accent, light }) => {
  footing(kit, 0, 0, 13, 13, 0.3, "#a9b466");
  for (const [x, z] of [
    [2, 2],
    [11, 2],
    [2, 11],
    [11, 11],
  ] as const) {
    kit.tube(
      "#e8d6a8",
      [
        [6.5, 0.35, 6.5],
        [x, 0.35, z],
      ],
      0.3,
    );
    shadow(kit, x - 1.2, z - 1.1, x + 1.2, z + 1.1, 0.34);
    kit.box(CREAM, [x - 1.2, 0.3, z - 1.1], [x + 1.2, 1.9, z + 1.1]);
    gable(kit, accent!, [x - 1.2, z - 1.1, x + 1.2, z + 1.1], 1.9, 1.1, { over: 0.2 });
    pane(kit, "front", z + 1.1, x - 0.35, 0.8, 0.7, 0.6, light!);
  }
  kit.cylinder(STONE, [6.5, 1.8, 6.5], 1.7, 3, { sides: 8, top: 1 });
  const centre: Point = [6.5, 7.1, 6.5];
  kit.sphere(body!, centre, 3.9, { edges: false, detail: 4 });
  // Lands, meridians and a brass equator.
  kit.animate(
    "spin",
    centre,
    (lands) => {
      for (const [a, up, r] of [
        [0.2, 0.45, 1.6],
        [0.9, 0.1, 1.3],
        [1.9, -0.35, 1.1],
        [-1.2, -0.1, 1.3],
        [3, 0.4, 1.4],
        [3.9, -0.2, 1],
      ] as const) {
        const to: Point = [
          centre[0] + Math.sin(a) * Math.cos(up) * 3.1,
          centre[1] + Math.sin(up) * 3.1,
          centre[2] + Math.cos(a) * Math.cos(up) * 3.1,
        ];
        lands.sphere(LEAF, to, r, { edges: false, detail: 1 });
      }
    },
    { period: 6 },
  );
  kit.torus(accent!, centre, 4.05, 0.18);
  kit.cylinder(accent!, [6.5, 11.3, 6.5], 0.2, 1);
  kit.animate("blink", [6.5, 11.8, 6.5], (lamp) => lamp.sphere(light!, [6.5, 11.8, 6.5], 0.4, { surface: "glow" }), {
    period: 1.8,
  });
};

/** A fat cloud carrying a little house, with its shadow far below. */
export const cloud: Model = (kit, { body, accent, light }) => {
  kit.sphere("#4a3550", [8.6, 0, 2], 1, { surface: "glass", edges: false, scale: [6, 0.04, 2] });
  kit.animate(
    "bob",
    [8, 6, 2],
    (cloud) => {
      const puffs = [
        [3, 5.2, 2.2, 1.9],
        [5.4, 6.2, 1.9, 2],
        [8, 6, 2.1, 1.95],
        [10.8, 6.6, 1.9, 2.2],
        [13, 5.4, 2.1, 2],
        [7, 4.8, 2.4, 1.6],
        [10, 4.8, 2.3, 1.7],
      ] as const;
      for (const [x, y, z, r] of puffs)
        cloud.sphere(body!, [x, y, z], r, { edges: false, detail: 3, scale: [1.1, 1, 0.95] });
      cloud.box(body!, [2.5, 3.6, 0.9], [13.6, 5.2, 3.3], { bevel: 0.8, edges: false });
      cloud.box(CREAM, [6.7, 7.4, 1], [9.3, 9.6, 3]);
      gable(cloud, accent!, [6.7, 1, 9.3, 3], 9.6, 1.3, { over: 0.25 });
      pane(cloud, "front", 3, 7.6, 8.2, 0.8, 0.8, light!);
      chimney(cloud, 7, 1.2, 10, 11.1);
    },
    { period: 5 },
  );
  kit.animate(
    "slide",
    [0, 0, 0],
    (rain) => {
      for (const x of [4, 7.5, 11])
        rain.tube(
          "#6a9cc0",
          [
            [x, 3.2, 2],
            [x - 0.3, 2.3, 2],
          ],
          0.18,
          { surface: "glow" },
        );
    },
    { period: 1.5, by: [-0.45, -1.3, 0] },
  );
};
