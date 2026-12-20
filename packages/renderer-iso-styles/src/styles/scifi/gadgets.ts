/** The newer objects as this style's consoles: moulded casings on skids, thick with screens, keys and hoses. */
import type { Kit, Point } from "../../kit.ts";
import { designed, type Paint } from "../design.ts";
import {
  aerial,
  AMBER,
  bolts,
  casing,
  CREAM,
  DARK,
  disc,
  front,
  grille,
  hose,
  HULL,
  keys,
  leds,
  light as pale,
  mech,
  plate,
  RED,
  scan,
  screen,
  SEAFOAM,
  seam,
  side,
  skid,
  STEEL,
  sticker,
  top,
} from "./parts.ts";

type Draw = (kit: Kit, paint: Paint) => void;

/** The skid every console stands on. */
const base = (kit: Kit, colour: string, z0 = 0.6, z1 = 7.4) => skid(kit, 0.4, z0, 9.6, z1, colour);

/** A tall bank of tape-like cartridges over the works. */
const nas: Draw = (kit, { body }) => {
  base(kit, body);
  mech(kit, [1.2, 1.4, 1.6], [8.8, 2.8, 6]);
  casing(kit, body, [1, 2.8, 1.4], [9, 8.2, 6], 0.8, "z");
  for (let i = 0; i < 4; i++) {
    const x = 1.6 + i * 1.75;
    plate(kit, DARK, front(6), x, 3.4, x + 1.5, 7.2, 0.15);
    plate(kit, CREAM, front(6.15), x + 0.25, 5.6, x + 1.25, 6.8);
    disc(kit, i % 2 ? RED : AMBER, front(6.15), x + 0.75, 4.4, 0.45, 0.2, true);
  }
  leds(kit, front(6), 2, 7.6, 10, 0.6, 0.3, 1.2);
  grille(kit, side(9), -5.4, 3.4, -2, 7);
};

/** A field beacon with a dome and twin aerials. */
const wifiHotspot: Draw = (kit, { body }) => {
  base(kit, body, 1.2, 6.8);
  casing(kit, body, [1.8, 1.4, 1.8], [8.2, 4, 6], 0.9);
  screen(kit, front(6), 2.4, 1.8, 5.6, 3.6);
  keys(kit, front(6), 6.1, 1.9, 3, 3, 0.55);
  kit.sphere(SEAFOAM, [5, 4, 3.8], 1.9, { scale: [1, 0.7, 1], surface: "glass" });
  kit.animate("spin", [5, 4.6, 3.8], (core) => core.box(AMBER, [4.4, 4.2, 3.6], [5.6, 5, 4], { surface: "glow" }), {
    period: 2,
  });
  aerial(kit, 2.6, 4, 2.6, 4.4);
  aerial(kit, 7.4, 4, 2.6, 5.2, SEAFOAM);
};

/** A desk terminal trailing its line. */
const modem: Draw = (kit, { body }) => {
  base(kit, body);
  casing(kit, body, [1.4, 1.4, 1.8], [8.6, 4.2, 6.2], 0.8);
  seam(kit, front(6.2), 1.8, 8.2, 2);
  leds(kit, front(6.2), 2, 3.2, 7, 0.6, 0.34, 0.8);
  plate(kit, CREAM, top(4.2), 2, 2.4, 8, 5.6, 0.2);
  screen(kit, top(4.4), 2.4, 2.8, 5.4, 5.2);
  grille(kit, top(4.4), 5.8, 2.8, 7.6, 5.2);
  hose(
    kit,
    [
      [8.6, 2.4, 3],
      [9.6, 3.6, 3],
      [8.8, 5.6, 2.4],
      [6, 5, 1.6],
    ],
    0.3,
  );
  aerial(kit, 2.4, 4.4, 2.2, 3);
};

/** A sensor head with a great lens, on a gimbal. */
const camera: Draw = (kit, { body }) => {
  base(kit, body, 1.2, 6.8);
  kit.cylinder(DARK, [5, 2.6, 4], 0.9, 2.6, { sides: 10 });
  hose(
    kit,
    [
      [3, 1.4, 5],
      [2.6, 3.4, 5],
      [3.4, 5, 4.4],
    ],
    0.24,
  );
  kit.animate(
    "sweep",
    [5, 6, 4],
    (head) => {
      casing(head, body, [2.6, 3.8, 1.8], [7.4, 8, 5.6], 1.2, "z");
      disc(head, DARK, front(5.6), 5, 5.9, 1.8, 0.5);
      disc(head, STEEL, front(6.1), 5, 5.9, 1.35, 0.25);
      disc(head, RED, front(6.3), 5, 5.9, 0.75, 0.2, true);
      disc(head, "#ffffff", front(6.5), 4.6, 6.3, 0.22, 0.08, true);
      plate(head, CREAM, top(8), 3.2, 2.4, 6.8, 5, 0.3);
      leds(head, side(7.4), -5, 4.4, 4, 0.55, 0.3, 1);
    },
    { period: 5 },
  );
};

/** A big monitor wall on a pedestal. */
const tv: Draw = (kit, { body }) => {
  base(kit, body, 2.4, 5.6);
  casing(kit, DARK, [3.6, 1.4, 3], [6.4, 2.6, 4.8], 0.3);
  casing(kit, body, [0.6, 2.4, 2.8], [9.4, 8.8, 4.8], 0.9, "z");
  screen(kit, front(4.8), 1.2, 3, 8, 8.2);
  scan(kit, front(4.8), 1.2, 3, 8, 8.2, 2.5);
  for (const y of [4, 5.4, 6.8]) disc(kit, y === 5.4 ? RED : AMBER, front(4.8), 8.7, y, 0.36, 0.25, true);
  aerial(kit, 8.4, 8.8, 3.6, 1.8);
};

/** A handheld slate in its charging cradle. */
const tablet: Draw = (kit, { body }) => {
  base(kit, body, 3, 6.4);
  casing(kit, DARK, [2.6, 1.4, 3.4], [7.4, 2.4, 5.8], 0.5);
  casing(kit, body, [2.4, 1.8, 3.8], [7.6, 9.6, 5], 0.8, "z");
  screen(kit, front(5), 2.9, 3, 7.1, 9);
  scan(kit, front(5), 2.9, 3, 7.1, 9, 3);
  for (const x of [3.8, 5, 6.2]) disc(kit, x === 5 ? RED : STEEL, front(5), x, 2.4, 0.3, 0.2, x === 5);
  hose(
    kit,
    [
      [7.6, 3, 4.4],
      [8.8, 2.6, 4.4],
      [8.4, 1.4, 5.6],
    ],
    0.2,
  );
};

/** A plasma tube in a socket of coils. */
const lightbulb: Draw = (kit, { body, light }) => {
  base(kit, body, 1.2, 6.8);
  casing(kit, body, [2.6, 1.4, 2], [7.4, 3.2, 6], 1);
  leds(kit, front(6), 3.2, 2, 5, 0.7, 0.34, 0.9);
  for (const y of [3.5, 4.1, 4.7]) kit.torus(STEEL, [5, y, 4], 1.5, 0.26);
  kit.cylinder(light, [5, 6.2, 4], 1.5, 3, { surface: "glow", sides: 18 });
  kit.sphere(light, [5, 7.7, 4], 1.5, { surface: "glow" });
  kit.animate(
    "throb",
    [5, 6.4, 4],
    (arc) =>
      arc.tube(
        RED,
        [
          [4.4, 4.8, 4],
          [5.6, 5.8, 4.4],
          [4.6, 6.8, 3.8],
          [5.4, 7.8, 4],
        ],
        0.14,
        { surface: "glow" },
      ),
    { period: 0.7 },
  );
  kit.sphere(SEAFOAM, [5, 6.4, 4], 2.4, { scale: [1, 1.25, 1], surface: "glass" });
  kit.cylinder(DARK, [5, 9.6, 4], 0.9, 0.5, { sides: 10 });
};

/** A power bus of sealed sockets. */
const powerStrip: Draw = (kit, { body }) => {
  skid(kit, 0, 2.3, 10, 5.8, body);
  casing(kit, body, [0.4, 1.4, 2.8], [9.6, 3, 5.2], 0.6);
  for (let i = 0; i < 4; i++) {
    const u = 1.6 + i * 2;
    disc(kit, DARK, top(3), u, 4, 0.75, 0.15);
    for (const dx of [-0.28, 0.28]) disc(kit, AMBER, top(3.15), u + dx, 4, 0.14, 0.05, true);
  }
  leds(kit, front(5.2), 1, 1.8, 8, 1, 0.34, 1.4);
  plate(kit, RED, top(3), 9, 3.4, 9.4, 4.6, 0.3);
  hose(
    kit,
    [
      [0.4, 2.2, 4],
      [0, 3.6, 4],
      [1, 4.6, 3],
    ],
    0.3,
  );
};

/** A sonic emitter: stacked drivers under grilles. */
const speaker: Draw = (kit, { body }) => {
  base(kit, body, 1, 7);
  casing(kit, body, [2, 1.4, 1.8], [8, 9, 5.8], 1.1, "z");
  for (const [y, r] of [
    [3.6, 1.8],
    [7, 1.15],
  ] as const) {
    disc(kit, DARK, front(5.8), 5, y, r, 0.35);
    disc(kit, STEEL, front(6.15), 5, y, r * 0.65, 0.15);
    kit.animate("throb", [5, y, 6.4], (cone) => cone.sphere(AMBER, [5, y, 6.3], r * 0.3, { surface: "glow" }), {
      period: 0.8,
    });
  }
  grille(kit, side(8), -5.2, 2.4, -2.4, 8);
  leds(kit, top(9), 3, 4, 7, 0.6, 0.34, 0.6);
  bolts(kit, front(5.8), 2, 1.4, 8, 9);
};

/** A ceiling emitter: a ringed saucer on a stalk. */
const accessPoint: Draw = (kit, { body }) => {
  base(kit, body, 1.2, 6.8);
  mech(kit, [3, 1.4, 2.4], [7, 3.4, 5.8]);
  kit.cylinder(body, [5, 4.4, 4], 3.6, 1.6, { sides: 16 });
  kit.cylinder(CREAM, [5, 5.4, 4], 2.8, 0.5, { sides: 16 });
  kit.sphere(SEAFOAM, [5, 5.6, 4], 1.6, { scale: [1, 0.55, 1], surface: "glow" });
  kit.animate(
    "throb",
    [5, 7.4, 4],
    (rings) => {
      for (const r of [2, 3]) rings.torus(SEAFOAM, [5, 7.4, 4], r, 0.13, { surface: "glow" });
    },
    { period: 1.5 },
  );
  leds(kit, front(7.5), 3.6, 4.2, 5, 0.6, 0.3, 1);
};

/** A plugboard desk, leads arcing between jacks. */
const patchPanel: Draw = (kit, { body }) => {
  base(kit, body);
  casing(kit, body, [0.8, 1.4, 1.6], [9.2, 6.4, 4.6], 0.7, "z");
  sticker(kit, front(4.6), 1.4, 5.2, 4.4, 6);
  for (let i = 0; i < 6; i++) {
    const u = 1.7 + i * 1.32;
    for (const y of [2.4, 3.8]) {
      disc(kit, DARK, front(4.6), u, y, 0.4, 0.2);
      disc(kit, i % 3 === 0 ? AMBER : STEEL, front(4.8), u, y, 0.18, 0.1, true);
    }
  }
  leds(kit, front(4.6), 5.2, 5.4, 6, 0.6, 0.3, 0.9);
  for (const [a, b, colour] of [
    [1.7, 5.66, RED],
    [3.02, 8.3, AMBER],
    [4.34, 6.98, SEAFOAM],
  ] as const) {
    hose(
      kit,
      [
        [a, 3.8, 4.8],
        [a, 3.2, 6],
        [(a + b) / 2, 1.8, 6.8],
        [b, 1.8, 5.8],
        [b, 2.4, 4.8],
      ],
      0.18,
      colour,
    );
  }
};

/** A cell stack with its charge gauge and busbars. */
const ups: Draw = (kit, { body }) => {
  base(kit, body);
  for (let i = 0; i < 3; i++) {
    const x = 1.2 + i * 2.6;
    kit.cylinder(body, [x + 1.1, 4.4, 3], 1.2, 5.8, { sides: 10 });
    kit.cylinder(CREAM, [x + 1.1, 7.5, 3], 0.8, 0.5, { sides: 10 });
    for (const y of [2.6, 4.6]) kit.torus(DARK, [x + 1.1, y, 3], 1.25, 0.14);
  }
  hose(
    kit,
    [
      [2.3, 7.8, 3],
      [3.6, 9, 3],
      [4.9, 7.8, 3],
      [6.2, 9, 3],
      [7.5, 7.8, 3],
    ],
    0.22,
    RED,
  );
  casing(kit, DARK, [2, 1.4, 4.6], [8, 4.8, 6.4], 0.5, "z");
  screen(kit, front(6.4), 2.3, 1.8, 5.4, 4.4);
  leds(kit, front(6.4), 5.9, 3.4, 3, 0.6, 0.36, 0.7);
  keys(kit, front(6.4), 5.9, 1.9, 3, 2, 0.55);
};

/** A plotter console feeding out its tape. */
const printer: Draw = (kit, { body }) => {
  base(kit, body);
  casing(kit, body, [1.2, 1.4, 1.6], [8.8, 5.4, 5.6], 0.8, "x");
  plate(kit, DARK, front(5.6), 2.2, 2.2, 7.8, 3, 0.15);
  kit.animate(
    "slide",
    [0, 0, 0],
    (tape) => {
      tape.box(CREAM, [2.6, 2.4, 5.4], [7.4, 2.55, 6.8]);
      for (const z of [5.8, 6.3])
        tape.line([
          [3, 2.58, z],
          [6.6, 2.58, z],
        ]);
    },
    { period: 2, by: [0, -0.5, 0.8] },
  );
  screen(kit, front(5.6), 2.2, 3.5, 5.2, 5);
  keys(kit, front(5.6), 5.8, 3.6, 4, 2, 0.55);
  kit.cylinder(CREAM, [5, 6, 2.8], 0.9, 6, { axis: "x", sides: 14 });
  for (const x of [1.9, 8.1]) kit.cylinder(RED, [x, 6, 2.8], 1.1, 0.3, { axis: "x", sides: 14 });
};

/** A transmitter mast over its control cabin. */
const cellTower: Draw = (kit, { body }) => {
  base(kit, body, 1.2, 6.8);
  casing(kit, body, [2.6, 1.4, 2.2], [7.4, 3.8, 5.8], 0.7);
  screen(kit, front(5.8), 3, 1.8, 5.6, 3.4);
  leds(kit, front(5.8), 6, 2.8, 3, 0.4, 0.26, 0.6);
  for (const [x, z] of [
    [3.6, 3],
    [6.4, 3],
    [5, 5],
  ] as const)
    kit.tube(
      STEEL,
      [
        [x, 3.8, z],
        [5, 8.8, 4],
      ],
      0.16,
    );
  for (const y of [5, 6.4, 7.8]) kit.torus(DARK, [5, y, 4], 1.5 - (y - 4) * 0.28, 0.12);
  for (const [dx, dz] of [
    [-1.1, 0],
    [1.1, 0],
    [0, 1.1],
  ] as const)
    casing(kit, CREAM, [4.6 + dx, 7.4, 3.7 + dz], [5.4 + dx, 9.2, 4.3 + dz], 0.2);
  aerial(kit, 5, 8.8, 4, 1.4);
  kit.animate(
    "throb",
    [5, 8.4, 4],
    (rings) => {
      for (const r of [2.3, 3.2]) rings.torus(AMBER, [5, 8.4, 4], r, 0.12, { surface: "glow" });
    },
    { period: 1.3 },
  );
};

/** A tracking array: a segmented dish on the works. */
const satelliteDish: Draw = (kit, { body }) => {
  base(kit, body);
  mech(kit, [2.4, 1.4, 2], [7.6, 3, 6]);
  casing(kit, body, [3, 3, 2.6], [7, 4.4, 5.4], 0.5);
  kit.animate(
    "sweep",
    [5, 6.4, 4],
    (dish) => {
      dish.cylinder(body, [5, 6.6, 4], 1.4, 1.6, { axis: "z", top: 3.3, sides: 10 });
      dish.torus(CREAM, [5, 6.6, 4.8], 3.3, 0.25, { axis: "z" });
      dish.cylinder(DARK, [5, 6.6, 4.75], 2.7, 0.12, { axis: "z", sides: 10 });
      for (const [dx, dy] of [
        [1.2, 1.2],
        [-1.2, 1.2],
        [1.2, -1.2],
        [-1.2, -1.2],
      ] as const)
        disc(dish, SEAFOAM, front(4.8), 5 + dx, 6.6 + dy, 0.55, 0.12, true);
      dish.tube(
        STEEL,
        [
          [5, 6.6, 4.7],
          [5, 6.6, 6.8],
        ],
        0.18,
      );
      dish.sphere(RED, [5, 6.6, 6.8], 0.5, { surface: "glow" });
    },
    { period: 6 },
  );
  hose(
    kit,
    [
      [7, 3.6, 4],
      [8.6, 4.4, 4.4],
      [8.6, 1.4, 5.6],
    ],
    0.24,
  );
};

/** A comms station with a coiled handset. */
const deskPhone: Draw = (kit, { body }) => {
  base(kit, body);
  casing(kit, body, [1.2, 1.4, 1.6], [8.8, 4.4, 6], 0.8, "x");
  screen(kit, top(4.4), 4.2, 1.9, 8.2, 3.6);
  keys(kit, top(4.4), 4.6, 4, 5, 3, 0.62);
  casing(kit, DARK, [1.6, 4.4, 1.8], [3.4, 5.4, 5.8], 0.7);
  for (const z of [2.4, 5.2]) kit.cylinder(CREAM, [2.5, 5.7, z], 0.85, 0.7, { sides: 10 });
  kit.tube(
    CREAM,
    [
      [2.5, 6, 2.4],
      [2.5, 6.8, 3.8],
      [2.5, 6, 5.2],
    ],
    0.42,
  );
  hose(
    kit,
    [
      [1.6, 4.8, 5.4],
      [0.6, 3.6, 6.4],
      [1.4, 2, 6.8],
      [3, 2.2, 6.2],
    ],
    0.16,
  );
  leds(kit, front(6), 4.6, 2.4, 6, 0.6, 0.34, 0.5);
};

/** A core with satellites circling it. */
const iotHub: Draw = (kit, { body, light }) => {
  base(kit, body, 1, 7);
  casing(kit, body, [2.6, 1.4, 2], [7.4, 3.8, 6], 1.6);
  leds(kit, front(6), 3.4, 2.4, 5, 0.65, 0.34, 0.8);
  kit.cylinder(DARK, [5, 4.6, 4], 0.7, 1.6, { sides: 8 });
  kit.sphere(light, [5, 6.2, 4], 1.4, { surface: "glow" });
  for (const [r, period] of [
    [2.6, 3],
    [3.6, 5],
  ] as const) {
    kit.animate(
      "spin",
      [5, 6.2, 4],
      (orbit) => {
        orbit.torus(STEEL, [5, 6.2, 4], r, 0.1);
        for (const way of [-1, 1])
          casing(orbit, way > 0 ? CREAM : SEAFOAM, [4.5 + way * r, 5.7, 3.5], [5.5 + way * r, 6.7, 4.5], 0.3);
      },
      { period },
    );
  }
};

/** An arcade cabinet, lit marquee and stick. */
const gamesConsole: Draw = (kit, { body }) => {
  base(kit, body, 1, 7);
  casing(kit, body, [2, 1.4, 1.4], [8, 4.2, 6], 0.7, "x");
  casing(kit, body, [2, 4.2, 1.4], [8, 9.4, 4], 0.7, "z");
  screen(kit, front(4), 2.6, 4.8, 7.4, 8);
  scan(kit, front(4), 2.6, 4.8, 7.4, 8, 2);
  leds(kit, front(4), 3, 8.5, 7, 0.6, 0.34, 0.4);
  plate(kit, CREAM, top(4.2), 2.3, 4.2, 7.7, 5.9, 0.25);
  kit.cylinder(STEEL, [3.4, 5, 5], 0.16, 1.2, { sides: 6 });
  kit.sphere(RED, [3.4, 5.7, 5], 0.45);
  for (const [u, z, c] of [
    [5.4, 5.2, RED],
    [6.2, 4.8, AMBER],
    [7, 5.2, SEAFOAM],
  ] as const)
    disc(kit, c, top(4.45), u, z, 0.34, 0.25, true);
  sticker(kit, front(6), 3.4, 2, 6.6, 3.6);
};

/** A fabricator chamber, its arm laying the part. */
const printer3d: Draw = (kit, { body, light }) => {
  base(kit, body);
  casing(kit, body, [1.2, 1.4, 1.4], [8.8, 3, 6.6], 0.8);
  screen(kit, front(6.6), 2, 1.6, 4.8, 2.8);
  leds(kit, front(6.6), 5.6, 2, 4, 0.6, 0.34, 0.9);
  for (const x of [1.6, 7.8]) casing(kit, CREAM, [x, 3, 3.4], [x + 0.6, 8.6, 4.6], 0.2);
  casing(kit, body, [1.4, 8.6, 3.2], [8.6, 9.6, 4.8], 0.4);
  for (let i = 0; i < 3; i++)
    kit.cylinder(i % 2 ? AMBER : pale(light), [5, 3.4 + i * 0.7, 4.4], 1.8 - i * 0.4, 0.65, { sides: 8 });
  kit.animate(
    "slide",
    [0, 0, 0],
    (head) => {
      casing(head, DARK, [3, 6.8, 3.6], [4.6, 8.4, 5.2], 0.3);
      head.cylinder(STEEL, [3.8, 6.4, 4.4], 0.4, 0.8, { top: 0.6, sides: 8 });
      head.sphere(RED, [3.8, 5.8, 4.4], 0.28, { surface: "glow" });
    },
    { period: 3, by: [2.4, 0, 0] },
  );
  kit.box(HULL, [2.2, 3.4, 5.9], [7.8, 8.4, 6.1], { surface: "glass" });
};

/** An emitter on a rail over its work bed. */
const laserCutter: Draw = (kit, { body }) => {
  base(kit, body);
  casing(kit, body, [0.8, 1.4, 1.2], [9.2, 3.2, 6.8], 0.8);
  plate(kit, DARK, top(3.2), 1.4, 2.4, 8.6, 6.2, 0.15);
  for (let x = 2; x < 8.4; x += 0.8) plate(kit, STEEL, top(3.35), x, 2.6, x + 0.2, 6, 0.08);
  for (const x of [0.9, 8.3]) casing(kit, CREAM, [x, 3.2, 3], [x + 0.8, 5.6, 4.2], 0.3);
  casing(kit, DARK, [0.9, 5.2, 3.2], [9.1, 6, 4], 0.25);
  kit.animate(
    "slide",
    [0, 0, 0],
    (head) => {
      casing(head, body, [1.8, 4.6, 2.8], [3.6, 6.8, 4.8], 0.4);
      head.cylinder(RED, [2.7, 4, 4.4], 0.11, 1.3, { surface: "glow", sides: 6 });
      head.sphere(AMBER, [2.7, 3.4, 4.4], 0.36, { surface: "glow" });
    },
    { period: 2.4, by: [4.6, 0, 0] },
  );
  hose(
    kit,
    [
      [2, 6, 3],
      [3, 8, 2],
      [6, 7.6, 2],
      [8.8, 3.2, 1.8],
    ],
    0.26,
  );
  screen(kit, front(6.8), 2, 1.6, 4.4, 3);
  keys(kit, front(6.8), 5.4, 1.8, 4, 2, 0.55);
};

/** A cipher vault with a combination dial. */
const vpn: Draw = (kit, { body }) => {
  base(kit, body, 1, 7);
  casing(kit, body, [1.8, 1.4, 1.6], [8.2, 7, 5.8], 1.2, "z");
  disc(kit, CREAM, front(5.8), 5, 4.2, 2.1, 0.3);
  kit.animate(
    "roll",
    [5, 4.2, 6.2],
    (dial) => {
      dial.cylinder(DARK, [5, 4.2, 6.2], 1.5, 0.3, { axis: "z", sides: 10 });
      dial.box(AMBER, [4.85, 4.2, 6.3], [5.15, 5.6, 6.45], { surface: "glow" });
      dial.cylinder(STEEL, [5, 4.2, 6.45], 0.55, 0.3, { axis: "z", sides: 8 });
    },
    { period: 4 },
  );
  hose(
    kit,
    [
      [3.2, 7, 3.6],
      [3.2, 8.8, 3.6],
      [5, 9.8, 3.6],
      [6.8, 8.8, 3.6],
      [6.8, 7, 3.6],
    ],
    0.5,
    STEEL,
  );
  leds(kit, front(5.8), 3.4, 1.8, 5, 0.65, 0.34, 0.9);
  bolts(kit, front(5.8), 1.8, 1.4, 8.2, 7);
};

/** A relay console: two belts of packets crossing its screens. */
const proxy: Draw = (kit, { body }) => {
  base(kit, body);
  mech(kit, [1.4, 1.4, 1.8], [8.6, 3, 5.8]);
  casing(kit, body, [2.6, 3, 1.8], [7.4, 6.6, 5], 0.8, "z");
  screen(kit, front(5), 3.2, 3.6, 6.8, 6);
  for (const [y, z, way, colour] of [
    [7.4, 3, 1, AMBER],
    [8.4, 4.2, -1, SEAFOAM],
  ] as const) {
    casing(kit, DARK, [0.8, y - 0.4, z - 0.5], [9.2, y, z + 0.5], 0.2);
    kit.animate(
      "slide",
      [0, 0, 0],
      (packet) => casing(packet, colour, [way > 0 ? 1 : 8, y, z - 0.45], [way > 0 ? 2 : 9, y + 0.8, z + 0.45], 0.2),
      { period: 2.4, by: [way * 7, 0, 0] },
    );
  }
  leds(kit, side(7.4), -4.4, 4, 4, 0.6, 0.34, 0.7);
  aerial(kit, 1.8, 3, 5.4, 2.6);
};

/** A transit conduit ribbed with collars. */
const tunnel: Draw = (kit, { body }) => {
  base(kit, body, 0.6, 7.4);
  for (const x of [1.2, 7.8]) casing(kit, DARK, [x, 1.4, 2], [x + 1, 3, 6], 0.3);
  kit.cylinder(body, [5, 4.4, 4], 2.4, 8.4, { axis: "x", sides: 14 });
  for (const x of [1, 3.4, 6.6, 9]) {
    kit.cylinder(CREAM, [x, 4.4, 4], 2.75, 0.7, { axis: "x", sides: 14 });
    kit.torus(DARK, [x, 4.4, 4], 2.75, 0.12, { axis: "x" });
  }
  kit.cylinder(DARK, [9.5, 4.4, 4], 1.9, 0.2, { axis: "x", sides: 14 });
  kit.sphere(SEAFOAM, [9.5, 4.4, 4], 1, { scale: [0.4, 1, 1], surface: "glow" });
  casing(kit, DARK, [3.8, 3.2, 6], [6.2, 5.6, 6.6], 0.3, "z");
  screen(kit, front(6.6), 4, 3.4, 6, 5.4);
  kit.animate(
    "slide",
    [0, 0, 0],
    (pulse) => pulse.torus(AMBER, [1.6, 4.4, 4], 2.55, 0.14, { axis: "x", surface: "glow" }),
    { period: 1.6, by: [6.8, 0, 0] },
  );
  hose(
    kit,
    [
      [2, 6.6, 3],
      [4, 8.2, 2.6],
      [7, 6.6, 3],
    ],
    0.3,
  );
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
