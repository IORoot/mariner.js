/** The newer objects grown for the biodome: rounded pods, glass domes, portholes and things taking root. */
import { type Kit, placed, type Point } from "../../kit.ts";
import { designed, type Paint } from "../design.ts";
import {
  bubbles,
  bush,
  DARK,
  disc,
  front,
  HULL,
  knob,
  lamps,
  moss,
  ORANGE,
  plate,
  plinth,
  pod,
  porthole,
  SAGE,
  screen,
  side,
  SLATE,
  slots,
  soft,
  vine,
  WATER,
} from "./parts.ts";

type Draw = (kit: Kit, paint: Paint) => void;

/** A glass dome over `[x, y, z]`, with its rim. */
const dome = (kit: Kit, [x, y, z]: Point, radius: number, tall = 1) => {
  kit.cylinder(HULL, [x, y, z], radius + 0.25, 0.4, { sides: 28 });
  kit.sphere("#cdeee8", [x, y, z], radius, { scale: [1, tall, 1], surface: "glass", detail: 4 });
  kit.line([
    [x - radius * 0.6, y + radius * tall * 0.55, z + radius * 0.6],
    [x - radius * 0.35, y + radius * tall * 0.8, z + radius * 0.45],
  ]);
};

const base = (kit: Kit, z = 0.4) => plinth(kit, 10, 8 - z * 2 + 0.8, 0.8, SAGE, 0.2);

const ripples = (kit: Kit, at: Point, radius: number, colour = WATER) =>
  kit.animate(
    "throb",
    at,
    (part) => {
      for (const r of [radius, radius * 1.45]) part.torus(colour, at, r, 0.13);
    },
    { period: 2 },
  );

/** A seed bank: drawers of seeds under a green roof. */
const nas: Draw = (kit, { body }) => {
  base(kit);
  pod(kit, body, [1, 0.8, 1.4], [9, 6.4, 6], 1.3);
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 3; i++) {
      const [u, v] = [1.8 + i * 2.2, 1.4 + row * 1.6];
      plate(kit, HULL, front(6), u, v, u + 1.9, v + 1.25);
      disc(kit, [WATER, ORANGE, WATER][(row + i) % 3]!, front(6.1), u + 0.55, v + 0.6, 0.3, 0.14, { surface: "glow" });
      plate(kit, DARK, front(6.1), u + 1.1, v + 0.5, u + 1.6, v + 0.75, 0.1);
    }
  }
  slots(kit, side(9), 2.2, 2, 5, 5, 0.6);
  moss(kit, 5, 6.4, 3.7, 3.4, 2, 3);
  bush(kit, 3, 6.4, 3, 1, 4);
  bush(kit, 7.2, 6.4, 4, 0.8, 9);
  lamps(
    kit,
    front(6),
    [
      [8.4, 5.9],
      [1.7, 5.9],
    ],
    0.2,
    ORANGE,
  );
};

/** A flower pod calling out, petals for aerials. */
const wifiHotspot: Draw = (kit, { body, accent }) => {
  base(kit);
  pod(kit, body, [2.6, 0.8, 2], [7.4, 3.6, 6], 2);
  porthole(kit, front(6), 5, 2.2, 1.1);
  for (const [x, lean] of [
    [3.4, -1],
    [6.6, 1],
  ] as const) {
    kit.tube(
      "#5d8a58",
      [
        [x, 3.6, 3.8],
        [x + lean * 0.4, 6, 3.8],
        [x + lean, 7.8, 3.8],
      ],
      0.18,
    );
    kit.sphere(accent, [x + lean, 8, 3.8], 0.7, { scale: [1, 0.7, 1] });
    kit.sphere("#bcd283", [x + lean * 0.5, 5.8, 3.8], 0.6, { scale: [1.3, 0.35, 0.7] });
  }
  ripples(kit, [5, 5.2, 4], 1.2);
  bush(kit, 8.4, 0.8, 5.6, 0.8, 2);
};

/** A message pod with bubbles going up its pipe. */
const modem: Draw = (kit, { body, accent }) => {
  base(kit);
  pod(kit, body, [1.2, 0.8, 2], [7.4, 3.8, 6], 1.2);
  for (let i = 0; i < 4; i++) knob(kit, front(6), 2.2 + i * 1.2, 2.6, 0.3, i % 2 ? ORANGE : WATER);
  plate(kit, DARK, front(6), 2, 1.2, 6.4, 1.8);
  kit.cylinder("#cdeee8", [8.6, 4.2, 3.6], 0.8, 6.8, { surface: "glass", sides: 14 });
  for (const y of [0.9, 7.6]) kit.cylinder(accent, [8.6, y, 3.6], 1, 0.4, { sides: 14 });
  bubbles(kit, [[8.6, 1.4, 3.6]], 1.8, 1.6, WATER, 0.25);
  kit.tube(
    SLATE,
    [
      [7.4, 2.4, 3.6],
      [8.6, 2.4, 3.6],
    ],
    0.3,
  );
  vine(kit, front(6), 6.8, 3.8, 2.6, 2);
  moss(kit, 3.4, 3.8, 3.8, 2, 1.6, 5);
};

/** A watching seed head: one round eye on a stem. */
const camera: Draw = (kit, { body }) => {
  base(kit);
  kit.tube(
    "#5d8a58",
    [
      [5, 0.8, 3],
      [4.2, 3, 3.4],
      [5, 5, 4],
    ],
    0.4,
  );
  bush(kit, 3.4, 0.8, 3, 1.2, 7);
  kit.animate(
    "sweep",
    [5, 6.6, 4],
    (head) => {
      head.sphere(body, [5, 6.6, 4], 2.3, { ...soft(body), detail: 4 });
      porthole(head, front(6.1), 5, 6.6, 1.4);
      head.sphere("#a3c46e", [4, 8.6, 3.6], 0.9, { scale: [1.4, 0.35, 0.8] });
    },
    { period: 5 },
  );
  lamps(kit, front(6.6), [[7.6, 1.4]], 0.3, ORANGE, 1.2);
};

/** A round aquarium window, the current drifting by. */
const tv: Draw = (kit, { body }) => {
  plinth(placed(kit, 1, [0, 0, 2.3]), 10, 3.5, 0.8, SAGE, 0.2);
  for (const x of [2, 7.2]) pod(kit, SLATE, [x, 0.8, 3], [x + 0.8, 2, 4.8], 0.3);
  kit.box(body, [0.6, 2, 3], [9.4, 8.6, 4.6], { bevel: 1.2 });
  screen(kit, front(4.6), 1.3, 2.7, 8.7, 7.9);
  kit.animate(
    "slide",
    [0, 0, 0],
    (fish) => {
      for (const [x, y] of [
        [2.2, 4],
        [3.6, 6],
      ] as const) {
        fish.sphere(ORANGE, [x, y, 4.95], 0.4, { scale: [1.4, 0.8, 0.4] });
        fish.sphere(ORANGE, [x - 0.6, y, 4.95], 0.25, { scale: [0.8, 1.2, 0.4] });
      }
    },
    { period: 4, by: [4, 0, 0] },
  );
  moss(kit, 5, 8.6, 3.8, 3, 0.8, 8);
  vine(kit, front(4.6), 8.9, 8.6, 4, 3, 0.2);
};

/** A leaf-reading slate propped in a planter. */
const tablet: Draw = (kit, { body }) => {
  plinth(placed(kit, 1, [0, 0, 2.9]), 10, 3.7, 0.8, SAGE, 0.2);
  pod(kit, HULL, [2, 0.8, 3.4], [8, 2.2, 6.2], 1);
  kit.box(body, [2.6, 1.8, 3.8], [7.4, 9.4, 4.8], { bevel: 0.6 });
  screen(kit, front(4.8), 3, 2.8, 7, 8.6);
  for (let i = 0; i < 4; i++)
    disc(kit, i % 2 ? ORANGE : HULL, front(5), 3.8 + (i % 2) * 2.4, 4 + Math.floor(i / 2) * 2.4, 0.55, 0.14, {
      surface: "glow",
    });
  bush(kit, 8, 0.8, 5.2, 0.9, 3);
  vine(kit, front(4.8), 7.2, 9.4, 3, 1, 0.25);
};

/** A glow-bulb: a firefly jar on its stand. */
const lightbulb: Draw = (kit, { body, light }) => {
  base(kit);
  pod(kit, body, [3, 0.8, 2.2], [7, 3, 5.8], 1.8);
  slots(kit, front(5.8), 4, 1.3, 6, 3, 0.45);
  kit.sphere(light, [5, 5.8, 4], 1.5, { surface: "glow", detail: 3 });
  dome(kit, [5, 3.2, 4], 2.4, 2.3);
  kit.animate(
    "spin",
    [5, 6, 4],
    (flies) => {
      for (const [r, y] of [
        [1.9, 5],
        [1.7, 7],
        [2.1, 6.2],
      ] as const)
        flies.sphere(ORANGE, [5 + r * Math.cos(y), y, 4 + r * Math.sin(y)], 0.22, { surface: "glow" });
    },
    { period: 4 },
  );
  bush(kit, 2, 0.8, 5.6, 0.8, 6);
};

/** A root with a bud at each socket. */
const powerStrip: Draw = (kit, { body }) => {
  plinth(placed(kit, 1, [0, 0, 2.2]), 10, 4.2, 0.8, SAGE, 0.2);
  pod(kit, body, [0.4, 0.5, 2.6], [9.6, 2.4, 5.4], 1.3);
  for (let i = 0; i < 4; i++) {
    const x = 1.6 + i * 2.2;
    kit.cylinder(HULL, [x, 2.6, 4], 0.8, 0.5, { sides: 16 });
    for (const dx of [-0.28, 0.28]) kit.cylinder(DARK, [x + dx, 2.9, 4], 0.14, 0.15, { sides: 8 });
    knob(kit, front(5.4), x, 1.4, 0.24, i % 2 ? WATER : ORANGE);
  }
  kit.tube(
    "#5d8a58",
    [
      [0.4, 1.4, 4],
      [0, 2.8, 4.6],
      [0.8, 3.6, 5.2],
      [1.8, 3.2, 5.8],
    ],
    0.2,
  );
  bush(kit, 9.2, 0.5, 5.6, 0.7, 4);
};

/** A great blossom horn. */
const speaker: Draw = (kit, { body, accent }) => {
  base(kit);
  pod(kit, body, [2.4, 0.8, 1.8], [7.6, 5.4, 5], 1.6);
  porthole(kit, front(5), 5, 2.8, 1.3, DARK);
  kit.cylinder(accent, [5, 6.6, 4.4], 0.6, 2.8, { axis: "z", top: 2.6, sides: 22 });
  kit.torus(HULL, [5, 6.6, 5.8], 2.6, 0.22, { axis: "z" });
  kit.sphere(ORANGE, [5, 6.6, 5.4], 0.7);
  kit.animate(
    "throb",
    [5, 6.6, 6.4],
    (waves) => {
      for (const r of [3.1, 3.8]) {
        for (const way of [-1, 1])
          waves.tube(
            WATER,
            [
              [5 + way * r * 0.7, 5, 6.4],
              [5 + way * r, 6.6, 6.4],
              [5 + way * r * 0.7, 8.2, 6.4],
            ],
            0.14,
          );
      }
    },
    { period: 1 },
  );
  moss(kit, 5, 5.4, 2.8, 2.2, 1, 2);
};

/** A spore dome sending its signal out. */
const accessPoint: Draw = (kit, { body, light }) => {
  base(kit);
  pod(kit, body, [2, 0.8, 1.4], [8, 2.6, 6.6], 2.4);
  lamps(
    kit,
    front(6.6),
    [
      [4, 1.7],
      [5, 1.7],
      [6, 1.7],
    ],
    0.24,
    ORANGE,
    1.3,
  );
  bush(kit, 5, 2.6, 4, 1.3, 5);
  kit.sphere(light, [5, 4.4, 4], 0.7, { surface: "glow" });
  dome(kit, [5, 2.8, 4], 2.4, 1.1);
  ripples(kit, [5, 6.4, 4], 1.6);
};

/** A trellis of ports with vines patched between. */
const patchPanel: Draw = (kit, { body }) => {
  base(kit);
  pod(kit, body, [0.6, 0.8, 2], [9.4, 5.8, 4.6], 0.8);
  for (let i = 0; i < 5; i++) {
    const u = 1.8 + i * 1.6;
    porthole(kit, front(4.6), u, 2.4, 0.6);
    knob(kit, front(4.6), u, 4.2, 0.26, i % 2 ? ORANGE : WATER);
  }
  for (const [a, b] of [
    [1.8, 5],
    [3.4, 8.2],
    [6.6, 8.2],
  ] as const) {
    kit.tube(
      "#5d8a58",
      [
        [a, 2.4, 4.9],
        [a, 1.6, 6],
        [(a + b) / 2, 1, 6.6],
        [b, 1.6, 6],
        [b, 2.4, 4.9],
      ],
      0.18,
    );
    kit.sphere("#a3c46e", [(a + b) / 2, 1.3, 6.6], 0.45, { scale: [1.3, 0.4, 0.8] });
  }
  moss(kit, 5, 5.8, 3.3, 4, 1.1, 6);
  bush(kit, 2, 5.8, 3, 0.9, 8);
};

/** Water cells turning a little wheel: stored power. */
const ups: Draw = (kit, { body, accent }) => {
  base(kit);
  for (const x of [1.6, 5]) {
    kit.cylinder("#cdeee8", [x + 1.3, 4, 3], 1.4, 5.6, { surface: "glass", sides: 18 });
    kit.cylinder(WATER, [x + 1.3, 3.2, 3], 1.15, 4, { surface: "glow", sides: 18 });
    for (const y of [1, 6.9]) kit.cylinder(body, [x + 1.3, y, 3], 1.6, 0.6, { sides: 18 });
    bubbles(kit, [[x + 1.3, 1.6, 4.25]], 1.4, 1.8);
    bush(kit, x + 1.3, 7.2, 3, 0.8, x);
  }
  pod(kit, HULL, [6.8, 0.8, 4.4], [9.2, 3, 6.4], 0.8);
  kit.animate(
    "roll",
    [8, 4.2, 5.8],
    (wheel) => {
      wheel.torus(accent, [8, 4.2, 5.8], 1.4, 0.22, { axis: "z" });
      for (const [dx, dy] of [
        [1.4, 0],
        [0, 1.4],
      ] as const)
        wheel.tube(
          SLATE,
          [
            [8 - dx, 4.2 - dy, 5.8],
            [8 + dx, 4.2 + dy, 5.8],
          ],
          0.14,
        );
    },
    { period: 3 },
  );
};

/** A leaf press printing on broad sheets. */
const printer: Draw = (kit, { body, accent }) => {
  base(kit);
  pod(kit, body, [1.2, 0.8, 1.6], [8.8, 4.6, 5.2], 1.4);
  plate(kit, DARK, front(5.2), 2.6, 1.8, 7.4, 2.5);
  kit.animate("slide", [0, 0, 0], (leaf) => leaf.box("#d6e8b0", [3, 2, 5], [7, 2.2, 6.6], { bevel: 0.08 }), {
    period: 2.4,
    by: [0, -0.4, 0.8],
  });
  for (const u of [2.4, 3.3]) knob(kit, front(5.2), u, 3.6, 0.3);
  screen(kit, front(5.2), 5.4, 2.9, 7.8, 4.2);
  kit.cylinder(accent, [5, 5.4, 2.8], 0.9, 6.4, { axis: "x", sides: 16 });
  for (const x of [1.7, 8.3]) disc(kit, HULL, side(x - 0.15), 2.8, 5.4, 1.1, 0.3);
  vine(kit, front(5.2), 8.2, 4.6, 3, 4);
};

/** A tall tree of dishes: the grove's mast. */
const cellTower: Draw = (kit, { body, accent }) => {
  base(kit);
  kit.cylinder("#8a6a48", [5, 4.4, 4], 0.7, 7.2, { sides: 10, top: 0.3 });
  pod(kit, body, [3.4, 0.8, 2.6], [6.6, 3, 5.6], 1.4);
  porthole(kit, front(5.6), 5, 1.9, 0.8);
  for (const [x, y, z] of [
    [3, 5.4, 4.4],
    [7, 6.4, 4],
    [4, 7.6, 3.4],
  ] as const) {
    kit.tube(
      "#8a6a48",
      [
        [5, y - 1, 4],
        [x, y, z],
      ],
      0.2,
    );
    kit.sphere(HULL, [x, y, z], 0.95, { scale: [1, 0.45, 1] });
    kit.sphere(accent, [x, y + 0.45, z], 0.35);
  }
  bush(kit, 5, 7.8, 4, 1.3, 3);
  ripples(kit, [5, 9, 4], 2);
};

/** A sun-catching bloom that follows the sky. */
const satelliteDish: Draw = (kit, { body, accent, light }) => {
  base(kit);
  pod(kit, body, [2.4, 0.8, 2], [7.6, 3, 6], 1.8);
  porthole(kit, front(6), 5, 1.9, 0.8);
  kit.tube(
    "#5d8a58",
    [
      [5, 3, 4],
      [5.6, 4.2, 4],
      [5, 5.6, 4],
    ],
    0.45,
  );
  kit.animate(
    "sweep",
    [5, 6.6, 4],
    (bloom) => {
      bloom.cylinder(HULL, [5, 6.8, 4.2], 0.9, 1.4, { axis: "z", top: 3.1, sides: 28 });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        bloom.sphere(accent, [5 + Math.cos(a) * 3, 6.8 + Math.sin(a) * 3, 4.9], 0.75, { scale: [1, 1, 0.35] });
      }
      bloom.sphere(light, [5, 6.8, 5.4], 0.8, { surface: "glow" });
    },
    { period: 7 },
  );
  bush(kit, 8.4, 0.8, 5.6, 0.8, 5);
};

/** A shell phone on a mossy rock. */
const deskPhone: Draw = (kit, { body, accent }) => {
  base(kit);
  pod(kit, body, [1.4, 0.8, 1.8], [8.6, 3.8, 6.2], 1.6);
  screen(kit, front(6.2), 2.4, 1.6, 5, 3.2);
  for (let row = 0; row < 2; row++)
    for (let col = 0; col < 3; col++) knob(kit, front(6.2), 5.8 + col * 0.75, 1.9 + row * 0.8, 0.26, HULL);
  kit.animate(
    "sweep",
    [5, 5, 3.4],
    (set) => {
      set.tube(
        accent,
        [
          [2.4, 4.4, 3.4],
          [2.8, 6, 3.4],
          [5, 6.6, 3.4],
          [7.2, 6, 3.4],
          [7.6, 4.4, 3.4],
        ],
        0.55,
      );
      for (const x of [2.4, 7.6]) set.sphere(accent, [x, 4.4, 3.4], 1.05, { scale: [1, 0.75, 1] });
    },
    { period: 0.7 },
  );
  moss(kit, 5, 3.8, 4.6, 2.4, 1.2, 7);
};

/** A hive-mind pod, seed drones circling. */
const iotHub: Draw = (kit, { body, light }) => {
  base(kit);
  pod(kit, body, [3, 0.8, 2], [7, 3.6, 6], 2);
  porthole(kit, front(6), 5, 2.2, 1);
  kit.sphere(light, [5, 4.8, 4], 1, { surface: "glow" });
  dome(kit, [5, 3.8, 4], 1.8, 1.2);
  kit.animate(
    "spin",
    [5, 6.4, 4],
    (seeds) => {
      for (let i = 0; i < 5; i++) {
        const [x, z] = [5 + Math.cos(i * 1.256) * 3.4, 4 + Math.sin(i * 1.256) * 3.4];
        seeds.sphere(HULL, [x, 6, z], 0.55);
        seeds.sphere("#a3c46e", [x, 6.6, z], 0.5, { scale: [1.6, 0.3, 0.7] });
        seeds.sphere(ORANGE, [x, 6, z + 0.5], 0.2, { surface: "glow" });
      }
    },
    { period: 7 },
  );
};

/** A play pod with a stick among the shrubs. */
const gamesConsole: Draw = (kit, { body, accent }) => {
  base(kit);
  pod(kit, body, [1, 0.8, 1.6], [9, 3.4, 6], 1.8);
  kit.box(HULL, [2.4, 3.4, 2], [7.6, 8, 3.4], { bevel: 0.8 });
  screen(kit, front(3.4), 2.9, 3.9, 7.1, 7.4);
  kit.animate("bob", [5, 5.6, 3.8], (sprite) => sprite.sphere(ORANGE, [5, 5.6, 3.8], 0.4, { surface: "glow" }), {
    period: 1,
  });
  kit.tube(
    SLATE,
    [
      [3, 3.4, 4.8],
      [2.8, 4.8, 4.8],
    ],
    0.2,
  );
  kit.sphere(accent, [2.8, 5, 4.8], 0.55);
  for (const [x, z] of [
    [6, 4.6],
    [7.2, 4.4],
    [6.8, 5.3],
  ] as const)
    kit.cylinder(ORANGE, [x, 3.55, z], 0.42, 0.35, { sides: 14 });
  bush(kit, 8.6, 0.8, 6, 0.9, 2);
  vine(kit, front(6), 1.8, 3.4, 2.4, 3);
};

/** A growing chamber, layer on layer under glass. */
const printer3d: Draw = (kit, { body }) => {
  base(kit);
  pod(kit, body, [1.6, 0.8, 1.4], [8.4, 2.8, 6.6], 1.4);
  lamps(
    kit,
    front(6.6),
    [
      [3, 1.8],
      [3.8, 1.8],
    ],
    0.24,
    ORANGE,
    1.1,
  );
  for (let i = 0; i < 4; i++)
    kit.cylinder(["#7fa85a", "#a3c46e", "#bcd283", "#e0efb8"][i]!, [5, 3.1 + i * 0.65, 4], 1.7 - i * 0.35, 0.6, {
      sides: 14,
    });
  dome(kit, [5, 3, 4], 2.7, 2);
  kit.tube(
    SLATE,
    [
      [5, 8.4, 4],
      [5, 9.4, 4],
    ],
    0.3,
  );
  kit.animate(
    "bob",
    [5, 7, 4],
    (nozzle) => {
      nozzle.cylinder(ORANGE, [5, 6.8, 4], 0.6, 0.9, { top: 0.9, sides: 12 });
      nozzle.tube(
        SLATE,
        [
          [5, 7.2, 4],
          [5, 8.4, 4],
        ],
        0.18,
      );
    },
    { period: 2 },
  );
};

/** A focused sunbeam etching a slab of wood. */
const laserCutter: Draw = (kit, { body, accent, light }) => {
  base(kit);
  pod(kit, body, [0.8, 0.8, 1.2], [9.2, 2.6, 6.8], 1);
  kit.box("#c9a06a", [1.6, 2.6, 3], [8.4, 2.9, 6.2], { bevel: 0.1 });
  for (const r of [0.6, 1.1]) kit.torus("#8a6a48", [5, 2.93, 4.6], r, 0.07);
  for (const x of [1, 8.2]) pod(kit, HULL, [x, 2.6, 2], [x + 0.8, 6, 3], 0.3);
  kit.box(accent, [1, 5.6, 2.1], [9, 6.2, 2.9], { bevel: 0.25 });
  kit.animate(
    "slide",
    [0, 0, 0],
    (lens) => {
      lens.tube(
        SLATE,
        [
          [2.6, 5.8, 2.5],
          [2.6, 5.6, 4.6],
        ],
        0.2,
      );
      lens.torus(HULL, [2.6, 5.4, 4.6], 0.9, 0.2);
      lens.cylinder("#cdeee8", [2.6, 5.4, 4.6], 0.75, 0.15, { surface: "glass" });
      lens.cylinder(light, [2.6, 4.1, 4.6], 0.1, 2.5, { surface: "glow", sides: 6 });
      lens.sphere(ORANGE, [2.6, 2.95, 4.6], 0.35, { surface: "glow" });
    },
    { period: 3, by: [4.8, 0, 0] },
  );
  bush(kit, 8.6, 2.6, 6, 0.7, 4);
};

/** A sealed seed vault with a great shackle of vine. */
const vpn: Draw = (kit, { body, accent }) => {
  base(kit);
  pod(kit, body, [2, 0.8, 2], [8, 5.8, 5.6], 1.8);
  porthole(kit, front(5.6), 5, 3.4, 1.9);
  plate(kit, DARK, front(6), 4.7, 2.4, 5.3, 3.8, 0.2, 0.2);
  disc(kit, ORANGE, front(6.1), 5, 4, 0.55, 0.2);
  kit.tube(
    accent,
    [
      [3.4, 5.6, 3.8],
      [3.4, 7.8, 3.8],
      [5, 9, 3.8],
      [6.6, 7.8, 3.8],
      [6.6, 5.6, 3.8],
    ],
    0.5,
  );
  vine(kit, front(5.6), 2.6, 5.8, 3.6, 1, 0.2);
  moss(kit, 6.4, 5.8, 3.8, 1.4, 1.4, 4);
  lamps(kit, front(5.6), [[7.2, 1.6]], 0.3, ORANGE, 1.6);
};

/** A relay pool: pods passed both ways along two channels. */
const proxy: Draw = (kit, { body }) => {
  base(kit);
  pod(kit, body, [3.4, 0.8, 2], [6.6, 5.4, 5], 1.2);
  porthole(kit, front(5), 5, 3.4, 1.2);
  for (const [y, z, way, colour] of [
    [6.6, 3, 1, ORANGE],
    [2.2, 6, -1, WATER],
  ] as const) {
    kit.cylinder("#cdeee8", [5, y, z], 0.75, 8.8, { axis: "x", surface: "glass", sides: 14 });
    for (const x of [0.7, 9.3]) kit.cylinder(HULL, [x, y, z], 0.95, 0.5, { axis: "x", sides: 14 });
    kit.animate(
      "slide",
      [0, 0, 0],
      (ball) => ball.sphere(colour, [way > 0 ? 1.4 : 8.6, y, z], 0.55, { surface: "glow" }),
      { period: 2.6, by: [way * 7.2, 0, 0] },
    );
  }
  bush(kit, 5, 5.6, 3.4, 1, 8);
};

/** A mossy burrow with a lit way through. */
const tunnel: Draw = (kit, { body, light }) => {
  plinth(kit, 10, 8, 0.6, SAGE, 0.2);
  const arch = (r: number): [number, number][] =>
    Array.from({ length: 13 }, (_, i) => {
      const a = (i / 12) * Math.PI;
      return [4 - Math.cos(a) * r, 0.6 + Math.sin(a) * r * 1.2];
    });
  kit.slab(body, arch(3.4), 1, 7.6, { axis: "x" });
  kit.slab(HULL, arch(3), 7.6, 8.4, { axis: "x" });
  kit.slab(DARK, arch(2.2), 8.35, 8.55, { axis: "x" });
  kit.slab(light, arch(1), 8.5, 8.6, { axis: "x", surface: "glow" });
  for (const x of [2, 4, 6]) kit.slab(SLATE, arch(3.55), x, x + 0.4, { axis: "x" });
  moss(kit, 4, 4.7, 4, 3, 1.6, 2);
  bush(kit, 3, 4.6, 3.6, 1.2, 1);
  bush(kit, 5.8, 4.6, 4.4, 0.9, 5);
  vine(kit, front(7.3), 5, 3.4, 2.6, 2);
  kit.animate("slide", [0, 0, 0], (pod_) => pod_.sphere(ORANGE, [8.7, 1.4, 4], 0.5, { surface: "glow" }), {
    period: 1.8,
    by: [1, 0, 0],
  });
};

const DRAWINGS: Readonly<Record<string, Draw>> = {
  nas,
  "wifi-hotspot": wifiHotspot,
  camera,
  tv,
  tablet,
  lightbulb,
  "power-strip": powerStrip,
  speaker,
  modem,
  "access-point": accessPoint,
  "patch-panel": patchPanel,
  ups,
  printer,
  "cell-tower": cellTower,
  "satellite-dish": satelliteDish,
  "desk-phone": deskPhone,
  "iot-hub": iotHub,
  "games-console": gamesConsole,
  "printer-3d": printer3d,
  "laser-cutter": laserCutter,
  vpn,
  proxy,
  tunnel,
};

export const gadgets = designed(DRAWINGS, (draw, kit, paint) => draw(kit, paint));
