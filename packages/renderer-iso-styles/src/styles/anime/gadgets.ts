/** The newer objects as this style's little machines: robots and contraptions with headlight eyes and stencilled codes. */
import type { Kit, Point } from "../../kit.ts";
import { designed, type Paint } from "../design.ts";
import {
  casing,
  code,
  CREAM,
  dark,
  front,
  gauge,
  lamp,
  NAVY,
  OLIVE,
  ORANGE,
  plate,
  screen,
  screws,
  shadow,
  side,
  SLATE,
  STEEL,
  stick,
  top,
  vents,
  wheel,
  YELLOW,
} from "./parts.ts";

type Draw = (kit: Kit, paint: Paint) => void;

/** What a machine stands on: most stay put, a few get about. */
type Mount = "boots" | "pads" | "legs" | "plinth" | "wheels" | "rolling";

/** The gap under a casing, from the ground to `y0`, filled by its mount. */
const mounted = (kit: Kit, mount: Mount, [x0, y0, z0]: Point, [x1, , z1]: Point) => {
  if (mount === "wheels" || mount === "rolling") {
    for (const x of [x0 + 1, x1 - 1]) {
      wheel(kit, [x, 0.8, z1 + 0.1], 0.8, 0.7, mount === "rolling");
      wheel(kit, [x, 0.8, z0 - 0.1], 0.8, 0.7);
    }
  } else if (mount === "plinth") {
    casing(kit, NAVY, [x0 - 0.3, 0, z0 - 0.3], [x1 + 0.3, y0 + 0.1, z1 + 0.3], 0.35);
    screws(kit, front(z1 + 0.3), x0 - 0.3, 0, x1 + 0.3, y0 + 0.1, 0.55);
  } else if (mount === "boots") {
    for (const x of [x0 + 1, x1 - 1]) casing(kit, NAVY, [x - 0.8, 0, z0 + 0.3], [x + 0.8, y0 + 0.2, z1 + 0.5], 0.45);
  } else {
    for (const [x, way] of [
      [x0 + 0.7, -1],
      [x1 - 0.7, 1],
    ] as const) {
      for (const [z, out] of [
        [z0 + 0.6, -1],
        [z1 - 0.6, 1],
      ] as const) {
        // Legs splay out to their pads; plain pads sit straight under the corners.
        const reach = mount === "legs" ? 0.8 : 0;
        const foot: Point = [x + way * reach, 0.2, z + out * reach];
        kit.cylinder(NAVY, foot, 0.55, 0.4, { sides: 14 });
        kit.tube(STEEL, [foot, [x, y0 + 0.2, z]], mount === "legs" ? 0.24 : 0.34);
        if (mount === "legs") kit.sphere(ORANGE, [x + way * 0.45, y0 * 0.65, z + out * 0.45], 0.3);
      }
    }
  }
};

/** A casing on its mount, its code on the flank. */
const chassis = (kit: Kit, colour: string, min: Point, max: Point, stencil: string, mount: Mount) => {
  const [x0, y0, z0] = min;
  const [x1, y1, z1] = max;
  shadow(kit, x0, z0, x1, z1);
  mounted(kit, mount, min, max);
  casing(kit, colour, min, max, 0.7);
  code(kit, side(x1), stencil, -z1 + 0.5, y0 + 0.5, Math.min(0.8, (y1 - y0) / 3));
};

/** A round base plate for the ones that stand still. */
const stand = (kit: Kit, colour: string, radius = 3) => {
  shadow(kit, 5 - radius, 4 - radius * 0.8, 5 + radius, 4 + radius * 0.8);
  kit.cylinder(NAVY, [5, 0.3, 4], radius, 0.6, { sides: 24 });
  kit.cylinder(colour, [5, 0.8, 4], radius * 0.85, 0.5, { sides: 24 });
};

/** Two headlight eyes on a front face. */
const eyes = (kit: Kit, z: number, x: number, y: number, gap: number, radius: number) => {
  for (const u of [x - gap / 2, x + gap / 2]) lamp(kit, front(z), u, y, radius);
};

const signal = (kit: Kit, [x, y, z]: Point, radius = 1.4) =>
  kit.animate(
    "throb",
    [x, y, z],
    (part) => {
      for (const r of [radius, radius * 1.45]) {
        for (const way of [-1, 1])
          part.tube(
            ORANGE,
            [
              [x + way * r * 0.7, y - r * 0.6, z],
              [x + way * r, y, z],
              [x + way * r * 0.7, y + r * 0.6, z],
            ],
            0.16,
          );
      }
    },
    { period: 1.4 },
  );

/** A three-drawer hauler, each drawer with its handle. */
const nas: Draw = (kit, { body, accent }) => {
  chassis(kit, body, [0.8, 1.2, 1.4], [9.2, 6.6, 6.2], "NAS-03", "plinth");
  for (let i = 0; i < 3; i++) {
    const x = 1.4 + i * 2.55;
    plate(kit, dark(body), front(6.2), x, 2, x + 2.2, 5.8, 0.2);
    plate(kit, NAVY, front(6.4), x + 0.45, 4.6, x + 1.75, 5.1);
    lamp(kit, front(6.4), x + 1.1, 3.1, 0.45);
  }
  vents(kit, top(6.6), 2, 2.4, 4.8, 8);
  stick(kit, 8.3, 6.6, 2.4, 1.6, accent);
};

/** A squat bot, two long ears listening. */
const wifiHotspot: Draw = (kit, { body, accent }) => {
  stand(kit, accent, 3);
  casing(kit, body, [2.4, 1, 2.2], [7.6, 4.6, 5.8], 1.4);
  eyes(kit, 5.8, 5, 3, 2.2, 0.75);
  for (const [x, lean] of [
    [3, -0.9],
    [7, 0.9],
  ] as const) {
    kit.tube(
      STEEL,
      [
        [x, 4.6, 3.4],
        [x + lean, 8, 3.4],
      ],
      0.24,
    );
    kit.sphere(ORANGE, [x + lean, 8.2, 3.4], 0.55);
  }
  signal(kit, [5, 6.4, 4], 1.1);
  code(kit, front(5.8), "WI-FI", 3.6, 1.3, 0.7);
};

/** A tracked delivery bot with a letter slot for a mouth. */
const modem: Draw = (kit, { body, accent, light }) => {
  chassis(kit, body, [1, 1.1, 1.8], [9, 4.6, 6], "MD-56", "pads");
  screen(kit, front(6), 1.8, 2, 5.4, 4, ORANGE);
  for (let i = 0; i < 3; i++) lamp(kit, front(6), 6.3 + i * 0.95, 3.4, 0.34, light);
  plate(kit, NAVY, front(6), 6, 1.8, 8.4, 2.3);
  casing(kit, accent, [2.4, 4.6, 2.4], [7.6, 5.4, 5.4], 0.4);
  kit.animate("slide", [0, 0, 0], (mail) => mail.box(CREAM, [4, 5.4, 3], [6, 6.6, 3.3]), {
    period: 2.2,
    by: [0, 1.2, 0],
  });
  stick(kit, 8, 4.6, 2.8, 2.6);
};

/** One great eye on a neck, looking about. */
const camera: Draw = (kit, { body, accent, light }) => {
  stand(kit, accent, 2.8);
  kit.cylinder(STEEL, [5, 2.4, 4], 0.6, 2.8, { sides: 12 });
  for (const y of [1.8, 2.6, 3.4]) kit.torus(NAVY, [5, y, 4], 0.7, 0.18);
  kit.animate(
    "sweep",
    [5, 5.8, 4],
    (head) => {
      casing(head, body, [2.8, 3.8, 2], [7.2, 8, 5.6], 1.6);
      lamp(head, front(5.6), 5, 5.9, 1.7, light);
      plate(head, accent, top(8), 2.8, 2.4, 7.2, 6.2, 0.35);
      code(head, side(7.2), "EYE", -5, 4.4, 0.8);
    },
    { period: 5 },
  );
  stick(kit, 8, 0.6, 5.4, 2.4);
};

/** A boxy set on stubby legs, rabbit-ear aerials up. */
const tv: Draw = (kit, { body, accent }) => {
  shadow(kit, 0.6, 2.8, 9.4, 5.4);
  for (const x of [2.4, 7.6]) casing(kit, NAVY, [x - 0.7, 0, 3], [x + 0.7, 1.4, 5.2], 0.4);
  casing(kit, body, [0.6, 1.2, 2.8], [9.4, 7.6, 5], 0.9);
  screen(kit, front(5), 1.2, 1.9, 7.2, 6.9, ORANGE);
  kit.animate("slide", [0, 0, 0], (bar) => plate(bar, CREAM, front(5.2), 1.5, 5.8, 6.9, 6.2, 0.1), {
    period: 2,
    by: [0, -3.4, 0],
  });
  for (const y of [5.8, 4.2]) lamp(kit, front(5), 8.3, y, 0.55, accent);
  vents(kit, front(5), 7.7, 1.9, 3.2, 3);
  for (const way of [-1, 1]) {
    kit.tube(
      STEEL,
      [
        [5, 7.6, 3.8],
        [5 + way * 2.4, 9.6, 3.8],
      ],
      0.14,
    );
    kit.sphere(ORANGE, [5 + way * 2.4, 9.6, 3.8], 0.3);
  }
};

/** A walking screen with a face made of apps. */
const tablet: Draw = (kit, { body, accent, light }) => {
  shadow(kit, 2, 3.3, 8, 6);
  for (const x of [3.4, 6.6]) casing(kit, NAVY, [x - 0.8, 0, 3.4], [x + 0.8, 1.5, 5.8], 0.4);
  casing(kit, body, [2, 1.3, 3.4], [8, 9.4, 4.9], 0.7);
  plate(kit, NAVY, front(4.9), 2.5, 2.2, 7.5, 8.6, 0.14);
  eyes(kit, 5, 5, 7, 2.4, 0.75);
  for (let i = 0; i < 6; i++) {
    const [x, y] = [2.9 + (i % 3) * 1.55, 2.6 + Math.floor(i / 3) * 1.6];
    plate(kit, [ORANGE, YELLOW, accent, light, STEEL, ORANGE][i]!, front(5.05), x, y, x + 1.1, y + 1.1, 0.14);
  }
  stick(kit, 8.6, 4.6, 4, 2);
};

/** A bulb-headed walker, glowing. */
const lightbulb: Draw = (kit, { body, accent, light }) => {
  stand(kit, accent, 2.6);
  casing(kit, body, [3.2, 1, 2.6], [6.8, 3.6, 5.4], 0.7);
  eyes(kit, 5.4, 5, 2.4, 1.6, 0.5);
  for (const y of [3.9, 4.45]) kit.cylinder(STEEL, [5, y, 4], 1.35, 0.4, { sides: 16 });
  kit.sphere(light, [5, 6.6, 4], 2.2, { surface: "glow", detail: 3 });
  kit.sphere(CREAM, [4.2, 7.4, 5.8], 0.45, { surface: "glow" });
  kit.tube(
    ORANGE,
    [
      [4.2, 4.6, 5.9],
      [4.6, 6.2, 6.1],
      [5, 5.2, 6.2],
      [5.4, 6.2, 6.1],
      [5.8, 4.6, 5.9],
    ],
    0.13,
  );
  kit.animate(
    "spin",
    [5, 6.6, 4],
    (sparks) => {
      for (const way of [-1, 1]) sparks.sphere(ORANGE, [5 + way * 3, 6.6, 4], 0.35, { detail: 0 });
    },
    { period: 2 },
  );
};

/** A long caterpillar of sockets, one face to a segment. */
const powerStrip: Draw = (kit, { body, accent }) => {
  shadow(kit, 0.2, 2.4, 9.8, 5.6);
  for (let i = 0; i < 4; i++) {
    const x = 0.2 + i * 2.4;
    casing(kit, i % 2 ? accent : body, [x, 0.6, 2.4], [x + 2.2, 3, 5.6], 0.7);
    for (const dx of [0.65, 1.55]) plate(kit, NAVY, front(5.6), x + dx - 0.2, 1.4, x + dx + 0.2, 2.4);
    casing(kit, NAVY, [x + 0.4, 0, 3], [x + 1.8, 0.8, 5.9], 0.3);
  }
  lamp(kit, top(3), 8.5, 4, 0.55);
  kit.tube(
    NAVY,
    [
      [0.3, 1.8, 4],
      [0, 3.4, 4],
      [0.6, 4.6, 4.6],
      [1.6, 4.4, 5],
    ],
    0.22,
  );
  kit.sphere(ORANGE, [1.6, 4.4, 5], 0.45);
};

/** A shouting bot: one great horn for a mouth. */
const speaker: Draw = (kit, { body, accent }) => {
  chassis(kit, body, [2, 1.1, 1.6], [8, 8.8, 5.8], "DB-90", "plinth");
  lamp(kit, front(5.8), 5, 3.4, 1.9, NAVY);
  kit.animate("throb", [5, 3.4, 6.4], (cone) => cone.sphere(ORANGE, [5, 3.4, 6.3], 0.6, { scale: [1, 1, 0.6] }), {
    period: 0.6,
  });
  eyes(kit, 5.8, 5, 7, 2.6, 0.7);
  plate(kit, accent, top(8.8), 2.4, 2, 7.6, 5.4, 0.3);
  vents(kit, front(5.8), 3.6, 5.6, 6, 6);
};

/** A saucer-headed bot beaming all round. */
const accessPoint: Draw = (kit, { body, accent, light }) => {
  stand(kit, accent, 2.6);
  casing(kit, dark(body), [3.8, 1, 2.8], [6.2, 4.4, 5.2], 0.6);
  eyes(kit, 5.2, 5, 3, 1.2, 0.4);
  kit.cylinder(body, [5, 5.1, 4], 3.8, 1.2, { sides: 24 });
  kit.sphere(accent, [5, 5.7, 4], 2.2, { scale: [1, 0.55, 1] });
  kit.animate(
    "spin",
    [5, 5.1, 4],
    (rim) => {
      for (let i = 0; i < 6; i++)
        rim.sphere(i % 2 ? ORANGE : light, [5 + Math.cos(i) * 3.8, 5.1, 4 + Math.sin(i) * 3.8], 0.36, {
          surface: "glow",
        });
    },
    { period: 4 },
  );
  signal(kit, [5, 8, 4], 1);
};

/** A crate of sockets, leads looping like tails. */
const patchPanel: Draw = (kit, { body, accent, light }) => {
  chassis(kit, body, [0.4, 1.2, 2], [9.6, 5.4, 5.2], "PP-24", "pads");
  for (let i = 0; i < 6; i++) {
    const x = 1 + i * 1.4;
    plate(kit, NAVY, front(5.2), x, 2.2, x + 1, 3.2);
    lamp(kit, front(5.2), x + 0.5, 4.3, 0.3, i % 2 ? light : ORANGE);
  }
  for (const [a, b, colour] of [
    [1.5, 4.3, ORANGE],
    [2.9, 7.1, YELLOW],
    [5.7, 8.5, accent],
  ] as const) {
    kit.tube(
      colour,
      [
        [a, 2.7, 5.4],
        [a, 1.6, 6.8],
        [(a + b) / 2, 0.6, 7.4],
        [b, 1.6, 6.8],
        [b, 2.7, 5.4],
      ],
      0.2,
    );
  }
  screws(kit, side(9.6), -5.2, 1.2, -2, 5.4);
};

/** A stout battery bot, charge on its chest. */
const ups: Draw = (kit, { body, accent }) => {
  chassis(kit, body, [1.6, 1.2, 1.6], [8.4, 7.4, 6], "UPS-9", "boots");
  plate(kit, NAVY, front(6), 2.2, 4.4, 7.8, 6.8);
  gauge(kit, front(6.2), 2.8, 4.8, 4.4, 1.6);
  eyes(kit, 6, 5, 2.8, 2.8, 0.7);
  for (const x of [2.8, 6]) {
    kit.cylinder(STEEL, [x + 0.6, 7.9, 3.8], 0.7, 1, { sides: 12 });
    kit.cylinder(x < 5 ? ORANGE : NAVY, [x + 0.6, 8.6, 3.8], 0.4, 0.4, { sides: 12 });
  }
  kit.tube(
    accent,
    [
      [3.4, 8.7, 3.8],
      [5, 9.8, 3.8],
      [6.6, 8.7, 3.8],
    ],
    0.18,
  );
};

/** A printing bot sticking its tongue of paper out. */
const printer: Draw = (kit, { body, accent, light }) => {
  chassis(kit, body, [1, 1.2, 1.6], [9, 5.2, 5.6], "PR-7", "pads");
  plate(kit, NAVY, front(5.6), 2.4, 2, 7.6, 2.8);
  kit.animate("slide", [0, 0, 0], (tongue) => tongue.box(CREAM, [2.8, 2.2, 5.4], [7.2, 2.4, 6.6]), {
    period: 2,
    by: [0, -0.5, 0.9],
  });
  eyes(kit, 5.6, 5, 4, 3.2, 0.65);
  casing(kit, accent, [2, 5.2, 2], [8, 6, 4], 0.35);
  kit.box(CREAM, [3, 6, 2.3], [7, 8.8, 2.7]);
  for (const y of [7, 7.6, 8.2])
    kit.line([
      [3.5, y, 2.72],
      [6.5, y, 2.72],
    ]);
  stick(kit, 8.2, 5.2, 4.4, 1.6, light);
};

/** A tall strider shouting from its mast. */
const cellTower: Draw = (kit, { body, accent }) => {
  shadow(kit, 2.4, 2.4, 7.6, 5.6);
  for (const x of [3, 7]) {
    casing(kit, NAVY, [x - 0.9, 0, 2.8], [x + 0.9, 1, 5.6], 0.3);
    kit.tube(
      STEEL,
      [
        [x, 0.8, 4],
        [x + (x < 5 ? -0.4 : 0.4), 2.8, 4],
        [x + (x < 5 ? 0.6 : -0.6), 4.6, 4],
      ],
      0.34,
    );
  }
  casing(kit, body, [3.2, 4.4, 2.6], [6.8, 7, 5.4], 0.9);
  eyes(kit, 5.4, 5, 5.8, 1.8, 0.6);
  code(kit, side(6.8), "5G", -5, 4.8, 0.8);
  kit.cylinder(accent, [5, 8.2, 4], 0.3, 2.4, { sides: 8 });
  kit.sphere(ORANGE, [5, 9.6, 4], 0.7);
  signal(kit, [5, 9, 4], 1.5);
};

/** A dish-headed bot searching the sky. */
const satelliteDish: Draw = (kit, { body, accent, light }) => {
  chassis(kit, accent, [1.8, 1.1, 2], [8.2, 3.6, 6], "SAT-1", "legs");
  eyes(kit, 6, 5, 2.4, 2.4, 0.55);
  kit.cylinder(STEEL, [5, 4.4, 4], 0.6, 1.6, { sides: 10 });
  kit.animate(
    "sweep",
    [5, 6.6, 4],
    (dish) => {
      dish.cylinder(body, [5, 6.8, 4], 1.2, 1.6, { axis: "z", top: 3.2, sides: 28 });
      dish.torus(NAVY, [5, 6.8, 4.8], 3.2, 0.24, { axis: "z" });
      dish.cylinder(CREAM, [5, 6.8, 4.75], 2.5, 0.1, { axis: "z", sides: 28 });
      dish.tube(
        STEEL,
        [
          [5, 6.8, 4.7],
          [5, 6.8, 6.6],
        ],
        0.16,
      );
      lamp(dish, front(6.6), 5, 6.8, 0.6, light);
    },
    { period: 6 },
  );
};

/** A ringing bot, its handset for a hat. */
const deskPhone: Draw = (kit, { body, accent }) => {
  chassis(kit, body, [1.6, 1.2, 2], [8.4, 6, 5.6], "TEL-1", "pads");
  screen(kit, front(5.6), 2.4, 4, 7.6, 5.6, ORANGE);
  for (let row = 0; row < 2; row++)
    for (let col = 0; col < 4; col++) lamp(kit, front(5.6), 3 + col * 1.35, 1.9 + row * 1.1, 0.34, CREAM);
  kit.animate(
    "sweep",
    [5, 7, 3.8],
    (set) => {
      set.tube(
        accent,
        [
          [2.4, 6.6, 3.8],
          [2.8, 7.8, 3.8],
          [5, 8.2, 3.8],
          [7.2, 7.8, 3.8],
          [7.6, 6.6, 3.8],
        ],
        0.55,
      );
      for (const x of [2.4, 7.6]) casing(set, accent, [x - 1, 6, 2.9], [x + 1, 7.2, 4.7], 0.45);
    },
    { period: 0.6 },
  );
};

/** A mother hub with little drones round it. */
const iotHub: Draw = (kit, { body, accent, light }) => {
  stand(kit, accent, 2.8);
  casing(kit, body, [3, 1, 2.2], [7, 5, 5.8], 1.8);
  lamp(kit, front(5.8), 5, 3.2, 1.2, light);
  stick(kit, 5, 5, 4, 2);
  kit.animate(
    "spin",
    [5, 5.6, 4],
    (drones) => {
      for (let i = 0; i < 3; i++) {
        const [x, z] = [5 + Math.cos(i * 2.09) * 3.7, 4 + Math.sin(i * 2.09) * 3.7];
        casing(drones, [body, ORANGE, OLIVE][i]!, [x - 0.65, 5, z - 0.65], [x + 0.65, 6.2, z + 0.65], 0.45);
        drones.sphere(NAVY, [x, 5.6, z + 0.7], 0.28);
        drones.box(STEEL, [x - 0.9, 6.3, z - 0.1], [x + 0.9, 6.45, z + 0.1]);
      }
    },
    { period: 6 },
  );
};

/** A handheld grown legs: screen, stick and round buttons. */
const gamesConsole: Draw = (kit, { body, accent, light }) => {
  shadow(kit, 0.6, 2.4, 9.4, 5.6);
  for (const x of [2.6, 7.4]) casing(kit, NAVY, [x - 0.9, 0, 2.6], [x + 0.9, 1.4, 5.8], 0.4);
  casing(kit, body, [0.6, 1.2, 2.6], [9.4, 7, 5.2], 1.6);
  screen(kit, front(5.2), 3.1, 3, 6.9, 6.2, ORANGE);
  plate(kit, NAVY, front(5.2), 1.3, 4.2, 2.7, 4.7, 0.2);
  plate(kit, NAVY, front(5.2), 1.75, 3.75, 2.25, 5.15, 0.2);
  for (const [x, y, c] of [
    [7.6, 4.5, ORANGE],
    [8.5, 5.2, light],
    [8.5, 3.8, YELLOW],
  ] as const)
    lamp(kit, front(5.2), x, y, 0.45, c);
  stick(kit, 3, 7, 3.8, 1.8, accent);
  stick(kit, 7, 7, 3.8, 1.8);
  code(kit, front(5.2), "PLAY", 3.8, 1.7, 0.7);
};

/** A builder bot stacking a tower with its arm. */
const printer3d: Draw = (kit, { body, accent, light }) => {
  chassis(kit, body, [0.8, 1, 1.4], [9.2, 2.8, 6.6], "3D", "plinth");
  for (let i = 0; i < 4; i++)
    casing(
      kit,
      i % 2 ? ORANGE : YELLOW,
      [2.4 + i * 0.25, 2.8 + i * 0.8, 3 + i * 0.2],
      [5.6 - i * 0.25, 3.6 + i * 0.8, 5.8 - i * 0.2],
      0.25,
    );
  casing(kit, accent, [7.4, 2.8, 2.4], [8.8, 8.4, 3.8], 0.4);
  eyes(kit, 3.8, 8.1, 7.4, 0.7, 0.3);
  kit.animate(
    "slide",
    [0, 0, 0],
    (arm) => {
      arm.tube(
        STEEL,
        [
          [7.6, 8, 3.2],
          [5.6, 9, 4],
          [4, 8.2, 4.4],
        ],
        0.3,
      );
      casing(arm, NAVY, [3.3, 6.8, 3.7], [4.7, 8.2, 5.1], 0.3);
      arm.cylinder(light, [4, 6.4, 4.4], 0.34, 0.8, { top: 0.6, sides: 10 });
    },
    { period: 2.4, by: [0.9, 0, 0] },
  );
};

/** A beam-eyed engraver bot bent over its bench. */
const laserCutter: Draw = (kit, { body, accent, light }) => {
  chassis(kit, body, [0.6, 1, 1.2], [9.4, 3, 6.8], "LZ-40", "legs");
  plate(kit, NAVY, top(3), 1.4, 3.4, 8.6, 6.2, 0.15);
  casing(kit, accent, [1, 3, 1.4], [9, 6, 2.8], 0.5);
  kit.animate(
    "slide",
    [0, 0, 0],
    (head) => {
      casing(head, OLIVE, [1.4, 4.4, 2.6], [3.8, 6.6, 5], 0.8);
      lamp(head, front(5), 2.6, 5.5, 0.65, light);
      head.cylinder(ORANGE, [2.6, 3.8, 4.6], 0.1, 1.4, { surface: "glow", sides: 6 });
      head.sphere(YELLOW, [2.6, 3.2, 4.6], 0.35, { surface: "glow" });
    },
    { period: 2.6, by: [4.8, 0, 0] },
  );
  stick(kit, 8.6, 6, 2, 2);
};

/** A guard bot wearing a padlock. */
const vpn: Draw = (kit, { body, accent, light }) => {
  chassis(kit, body, [2, 1.2, 2], [8, 6.2, 5.8], "VPN", "boots");
  kit.tube(
    STEEL,
    [
      [3.2, 6.2, 3.8],
      [3.2, 8.4, 3.8],
      [5, 9.6, 3.8],
      [6.8, 8.4, 3.8],
      [6.8, 6.2, 3.8],
    ],
    0.55,
  );
  plate(kit, accent, front(5.8), 2.6, 1.8, 7.4, 5.6, 0.25);
  eyes(kit, 6, 5, 4.5, 2.2, 0.55);
  plate(kit, NAVY, front(6.05), 4.7, 2.2, 5.3, 3.4);
  kit.cylinder(NAVY, [5, 3.4, 6.15], 0.55, 0.2, { axis: "z", sides: 12 });
  lamp(kit, top(6.2), 5, 5, 0.5, light);
};

/** A go-between bot passing parcels on. */
const proxy: Draw = (kit, { body, accent, light }) => {
  chassis(kit, body, [2.6, 1.2, 1.8], [7.4, 6, 5.4], "PX-2", "rolling");
  eyes(kit, 5.4, 5, 4.4, 2, 0.65);
  screen(kit, front(5.4), 3.4, 2, 6.6, 3.4, ORANGE);
  for (const [x, way] of [
    [2.6, -1],
    [7.4, 1],
  ] as const) {
    kit.tube(
      STEEL,
      [
        [x, 4, 3.8],
        [x + way * 1.4, 4.6, 4.4],
        [x + way * 1.6, 3.4, 5.6],
      ],
      0.25,
    );
    kit.sphere(accent, [x + way * 1.6, 3.4, 5.6], 0.45);
  }
  kit.animate("slide", [0, 0, 0], (box) => casing(box, ORANGE, [0.4, 6.4, 2.8], [2.2, 8, 4.6], 0.3), {
    period: 3,
    by: [7.4, 0, 0],
  });
  stick(kit, 5, 6, 3, 1.6, light);
};

/** A burrowing machine boring its own tunnel. */
const tunnel: Draw = (kit, { body, accent, light }) => {
  shadow(kit, 0.4, 1, 9.4, 7);
  for (const x of [1.6, 4, 6.4]) wheel(kit, [x, 0.9, 6.6], 0.9, 0.7, true);
  casing(kit, NAVY, [0.6, 0.6, 1.4], [7.6, 1.8, 6.6], 0.5);
  kit.cylinder(body, [4, 4, 4], 2.8, 6.8, { axis: "x", sides: 24 });
  for (const x of [1.4, 4, 6.6]) kit.torus(accent, [x, 4, 4], 2.85, 0.25, { axis: "x" });
  kit.animate("spin", [8.2, 4, 4], (still) => still.sphere(STEEL, [8.2, 4, 4], 0.1), { period: 1 });
  kit.cylinder(OLIVE, [8.4, 4, 4], 2.6, 1.8, { axis: "x", top: 0.4, sides: 10 });
  for (const [y, z] of [
    [5.2, 4],
    [3, 5.2],
    [3, 2.8],
  ] as const)
    kit.sphere(ORANGE, [8.4, y, z], 0.45, { detail: 0 });
  lamp(kit, front(6.7), 3, 4.6, 0.8, light);
  code(kit, front(6.75), "TN-8", 4.6, 3.4, 0.9);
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
