/** The newer objects as this style's city: blocks, lots, masts and vans. */
import { type Kit, placed, type Point } from "../../kit.ts";
import { designed, type Paint } from "../design.ts";
import {
  BLUE,
  block,
  DARK,
  fan,
  front,
  GLASS,
  glaze,
  lot,
  LOT,
  mast,
  NAVY,
  PALE,
  patch,
  right,
  roof,
  SKIN,
  STONE,
  stroke,
  top,
  unit,
  van,
  WHITE,
  windows,
  YELLOW,
} from "./parts.ts";

type Draw = (kit: Kit, paint: Paint) => void;

const lamp = (kit: Kit, at: Point, radius = 0.28, period = 1.5, colour = YELLOW) =>
  kit.animate("blink", at, (on) => on.sphere(colour, at, radius, { surface: "glow" }), { period });

/** A little person, to give the scale. */
const person = (kit: Kit, x: number, z: number, coat = BLUE) => {
  kit.cylinder(coat, [x, LOT + 0.55, z], 0.25, 1.1, { sides: 8 });
  kit.sphere(SKIN, [x, LOT + 1.3, z], 0.24);
};

const rings = (kit: Kit, at: Point, radius: number) =>
  kit.animate(
    "throb",
    at,
    (part) => {
      for (const r of [radius, radius * 1.45]) part.torus(YELLOW, at, r, 0.11);
    },
    { period: 1.8 },
  );

/** A record store: an archive block of drawer-like balconies. */
const nas: Draw = (kit, { body, accent }) => {
  lot(kit, 10, 8);
  kit.box(body, [1, LOT, 1.4], [9, 6.6, 6]);
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 4; i++) {
      const [x, y] = [1.4 + i * 1.9, LOT + 0.6 + row * 1.85];
      kit.box(row === 1 && i === 2 ? YELLOW : WHITE, [x, y, 6], [x + 1.6, y + 1.3, 6.4]);
      patch(kit, NAVY, front(6.4), x + 0.45, y + 0.55, x + 1.15, y + 0.8);
    }
  }
  windows(kit, right(9), 1.8, 1, 5.6, 6);
  roof(kit, accent, STONE, [1, 1.4, 9, 6], 6.6);
  fan(kit, 3, 7, 3.6, 0.9);
  unit(kit, 6, 6.95, 2.6, 1.8, 1.2);
  lamp(kit, [8.4, 7.3, 5], 0.3);
};

/** A transmitter house with its mast. */
const wifiHotspot: Draw = (kit, { body, accent }) => {
  lot(kit, 10, 8);
  block(kit, body, accent, [2, 1.6, 8, 6], LOT, 3.6);
  mast(kit, 5, 3.8, 3.9, 9, 1.4);
  rings(kit, [5, 8, 3.8], 1.3);
  unit(kit, 6, 3.95, 4.4);
  person(kit, 8.8, 6.6);
};

/** A post depot, its vans coming and going. */
const modem: Draw = (kit, { body, accent, light }) => {
  lot(kit, 10, 8);
  block(kit, body, accent, [0.8, 0.8, 9.2, 4], LOT, 3.6);
  for (let i = 0; i < 4; i++) {
    patch(kit, DARK, front(4), 1.4 + i * 1.9, LOT, 2.7 + i * 1.9, 2);
    lamp(kit, [2.05 + i * 1.9, 2.55, 4.15], 0.17, 1 + i * 0.35, light);
  }
  kit.box(NAVY, [0.5, LOT, 5], [9.5, LOT + 0.05, 7.2], { edges: false });
  kit.animate("slide", [0, 0, 0], (run) => van(run, accent, 0.8, LOT, 5.5), { period: 4, by: [6, 0, 0] });
  mast(kit, 8.4, 2, 3.9, 6.6);
};

/** A watch post: a cabin on a pillar, its lens sweeping the lot. */
const camera: Draw = (kit, { body, accent }) => {
  lot(kit, 10, 8);
  kit.cylinder(STONE, [5, 2.6, 4], 0.8, 4.4, { sides: 12 });
  kit.cylinder(accent, [5, 5, 4], 1.7, 0.4, { sides: 20 });
  kit.animate(
    "sweep",
    [5, 6.4, 4],
    (head) => {
      head.box(body, [3.6, 5.4, 2.8], [6.4, 7.6, 5.6], { bevel: 0.3 });
      head.box(accent, [3.4, 7.6, 2.6], [6.6, 8, 6.2]);
      head.cylinder(WHITE, [5, 6.4, 6], 1, 0.9, { axis: "z" });
      head.cylinder(DARK, [5, 6.4, 6.55], 0.72, 0.3, { axis: "z" });
      head.sphere(GLASS, [5, 6.4, 6.65], 0.42, { surface: "glow" });
    },
    { period: 5 },
  );
  lamp(kit, [5, 8.4, 4], 0.3, 1.2);
  block(kit, WHITE, accent, [0.8, 1, 2.8, 3], LOT, 2);
  person(kit, 7.8, 6.2);
};

/** A billboard over the street, its figures rising. */
const tv: Draw = (kit, { body, accent, light }) => {
  lot(placed(kit, 1, [0, 0, 2.3]), 10, 3.5);
  for (const x of [2.2, 7.4]) kit.box(DARK, [x, LOT, 3.7], [x + 0.4, 3, 4.1]);
  kit.box(accent, [0.4, 2.6, 3.5], [9.6, 8.4, 4.4]);
  kit.box(body, [0.9, 3.1, 4.3], [9.1, 7.9, 4.55], { surface: "glow" });
  for (let i = 0; i < 4; i++)
    patch(kit, i === 3 ? YELLOW : BLUE, front(4.55), 1.5 + i * 1.1, 3.5, 2.3 + i * 1.1, 4.4 + i * 0.75);
  for (let i = 0; i < 3; i++) patch(kit, NAVY, front(4.55), 6.2, 6.6 - i * 1, 8.6 - (i % 2) * 0.7, 7.1 - i * 1);
  for (const x of [1.6, 5, 8.4]) lamp(kit, [x, 8.75, 4.4], 0.22, 1.2 + x * 0.1, light);
  person(kit, 8.6, 5.2);
};

/** A slim glass-fronted slab, tiled like a home screen. */
const tablet: Draw = (kit, { body, accent, light }) => {
  lot(placed(kit, 1, [0, 0, 2.9]), 10, 3.7);
  kit.box(accent, [2.2, LOT, 3.4], [7.8, 9, 5.2], { bevel: 0.35 });
  kit.box(body, [2.6, LOT + 0.8, 5.1], [7.4, 8.4, 5.35], { surface: "glow" });
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const colour = [BLUE, YELLOW, WHITE, NAVY][(row * 2 + col) % 4]!;
      patch(kit, colour, front(5.35), 2.95 + col * 1.45, 2 + row * 1.7, 4.05 + col * 1.45, 3.3 + row * 1.7);
    }
  }
  lamp(kit, [6.9, 8.75, 5.4], 0.2, 2, light);
};

/** A landmark lamp on the square. */
const lightbulb: Draw = (kit, { accent, light }) => {
  lot(kit, 10, 8);
  kit.cylinder(STONE, [5, 0.9, 4], 2.4, 0.9, { sides: 24 });
  kit.cylinder(accent, [5, 2.6, 4], 0.9, 2.5, { sides: 16, top: 0.7 });
  for (const y of [3.5, 3.95, 4.4]) kit.cylinder(y === 3.95 ? DARK : STONE, [5, y, 4], 1.15, 0.45, { sides: 16 });
  kit.sphere(light, [5, 6.6, 4], 2.3, { surface: "glow", detail: 3 });
  kit.animate(
    "spin",
    [5, 6.6, 4],
    (orbit) => {
      orbit.torus(accent, [5, 6.6, 4], 2.9, 0.1);
      orbit.sphere(WHITE, [7.9, 6.6, 4], 0.3);
    },
    { period: 4 },
  );
  person(kit, 8.4, 6.2);
  person(kit, 1.8, 5.6, NAVY);
};

/** A row of charging kiosks along the kerb. */
const powerStrip: Draw = (kit, { body, accent, light }) => {
  lot(placed(kit, 1, [0, 0, 2.2]), 10, 4.2);
  kit.box(DARK, [0.4, LOT, 3], [9.6, LOT + 0.4, 5], { edges: false });
  for (let i = 0; i < 4; i++) {
    const x = 0.8 + i * 2.2;
    kit.box(body, [x, LOT, 3.2], [x + 1.6, 3.4, 4.8], { bevel: 0.2 });
    kit.box(accent, [x - 0.1, 3.4, 3.1], [x + 1.7, 3.8, 4.9]);
    for (const dx of [0.35, 0.95]) patch(kit, DARK, front(4.8), x + dx, 1.9, x + dx + 0.3, 2.6);
    lamp(kit, [x + 0.8, 4.1, 4], 0.22, 0.9 + i * 0.4, light);
  }
  van(kit, BLUE, 3.4, LOT, 4.6);
};

/** A concert hall with a great sounding shell. */
const speaker: Draw = (kit, { body, accent, light }) => {
  lot(kit, 10, 8);
  block(kit, body, accent, [2, 1, 8, 4.6], LOT, 8, { lit: 0 });
  for (const [y, r] of [
    [2.9, 1.9],
    [6, 1.1],
  ] as const) {
    kit.cylinder(WHITE, [5, y, 4.75], r, 0.4, { axis: "z", sides: 24 });
    kit.cylinder(NAVY, [5, y, 4.95], r * 0.75, 0.2, { axis: "z", sides: 24 });
    kit.animate("throb", [5, y, 5.1], (cone) => cone.sphere(light, [5, y, 5.05], r * 0.3, { scale: [1, 1, 0.5] }), {
      period: 0.8,
    });
  }
  for (const [x, z] of [
    [1.2, 6],
    [8.8, 6],
  ] as const)
    person(kit, x, z);
  kit.animate(
    "throb",
    [5, 2.9, 5.4],
    (waves) => {
      for (const r of [2.6, 3.2])
        waves.tube(
          YELLOW,
          [
            [5 - r, 2, 5.4],
            [5 - r * 1.15, 2.9, 5.4],
            [5 - r, 3.8, 5.4],
          ],
          0.12,
        );
    },
    { period: 1.2 },
  );
};

/** A round pavilion giving out its signal. */
const accessPoint: Draw = (kit, { body, accent, light }) => {
  lot(kit, 10, 8);
  kit.cylinder(body, [5, 1.8, 4], 3, 2.8, { sides: 24 });
  for (let i = -3; i <= 3; i++)
    patch(
      kit,
      GLASS,
      front(4 + Math.cos(i * 0.32) * 3),
      4.75 + Math.sin(i * 0.32) * 3,
      1.2,
      5.25 + Math.sin(i * 0.32) * 3,
      2.6,
    );
  kit.cylinder(accent, [5, 3.4, 4], 3.4, 0.5, { sides: 24 });
  kit.sphere(WHITE, [5, 3.6, 4], 2, { scale: [1, 0.6, 1], detail: 3 });
  lamp(kit, [5, 5, 4], 0.35, 1.3, light);
  rings(kit, [5, 6.2, 4], 1.6);
};

/** A terminal of numbered bays with cables run overhead. */
const patchPanel: Draw = (kit, { body, accent, light }) => {
  lot(kit, 10, 8);
  block(kit, body, accent, [0.6, 1, 9.4, 4.4], LOT, 4, { lit: 0 });
  for (let i = 0; i < 6; i++) {
    const x = 1 + i * 1.4;
    patch(kit, WHITE, front(4.4), x, LOT, x + 1, 2.6, 0.12);
    patch(kit, DARK, front(4.4), x + 0.2, LOT, x + 0.8, 2.1, 0.18);
    lamp(kit, [x + 0.5, 3.1, 4.6], 0.16, 0.9 + (i % 3) * 0.5, light);
  }
  for (let i = 0; i < 3; i++) {
    const [a, b] = [1.5 + i * 1.4, 5.7 + i * 1.4];
    kit.tube(
      [YELLOW, BLUE, NAVY][i]!,
      [
        [a, 1.4, 4.7],
        [(a + b) / 2, 0.8, 6 + i * 0.5],
        [b, 1.4, 4.7],
      ],
      0.17,
    );
  }
};

/** A power substation: cells in a yard, charge climbing. */
const ups: Draw = (kit, { body, accent, light }) => {
  lot(kit, 10, 8);
  for (let i = 0; i < 3; i++) {
    const x = 1 + i * 2.2;
    kit.box(body, [x, LOT, 2], [x + 1.8, 5.4, 4.6], { bevel: 0.2 });
    kit.box(accent, [x + 0.5, 5.4, 2.8], [x + 1.3, 5.9, 3.8]);
    for (let k = 0; k < 4; k++) patch(kit, NAVY, front(4.6), x + 0.35, 1 + k * 1, x + 1.45, 1.7 + k * 1);
    kit.animate("blink", [x, 4, 4.6], (cell) => patch(cell, light, front(4.75), x + 0.35, 4, x + 1.45, 4.7), {
      period: 1 + i * 0.4,
    });
  }
  block(kit, WHITE, accent, [7.8, 2, 9.4, 4.6], LOT, 3);
  kit.tube(
    DARK,
    [
      [1.9, 6.1, 3.3],
      [5, 7.2, 3.3],
      [8.6, 3.4, 3.3],
    ],
    0.07,
  );
  for (let x = 0.8; x < 9.5; x += 0.9) kit.box(DARK, [x, LOT, 6.6], [x + 0.12, 1.4, 6.75]);
  kit.box(DARK, [0.8, 1.2, 6.62], [9.3, 1.34, 6.72]);
};

/** A print works with paper rolling out of the dock. */
const printer: Draw = (kit, { body, accent }) => {
  lot(kit, 10, 8);
  block(kit, body, accent, [0.8, 0.8, 7, 4.2], LOT, 4.6);
  kit.box(STONE, [7.4, LOT, 1], [8.8, 7, 2.4]);
  kit.box(accent, [7.3, 6.4, 0.9], [8.9, 7, 2.5]);
  kit.animate("slide", [8.1, 7.2, 1.7], (steam) => steam.sphere(WHITE, [8.1, 7.6, 1.7], 0.6), {
    period: 3,
    by: [0.4, 1.4, 0],
  });
  patch(kit, DARK, front(4.2), 2, LOT + 0.4, 5.6, 2);
  kit.animate("slide", [3.8, 1.4, 4.2], (sheet) => sheet.box(WHITE, [2.4, 1.2, 4], [5.2, 1.35, 5.6]), {
    period: 2,
    by: [0, -0.4, 1],
  });
  for (let i = 0; i < 4; i++) kit.box(WHITE, [2.4, LOT + i * 0.22, 5.6], [5.2, LOT + 0.18 + i * 0.22, 7]);
  van(kit, BLUE, 6.4, LOT, 5.4);
};

/** A telecom tower with antenna panels round its head. */
const cellTower: Draw = (kit, { body, accent }) => {
  lot(kit, 10, 8);
  for (const [x, z] of [
    [3.6, 2.6],
    [6.4, 2.6],
    [3.6, 5.4],
    [6.4, 5.4],
  ] as const)
    kit.tube(
      accent,
      [
        [x, LOT, z],
        [5 + (x - 5) * 0.3, 8.4, 4 + (z - 4) * 0.3],
      ],
      0.16,
    );
  for (const y of [2.4, 4.4, 6.4]) kit.cylinder(STONE, [5, y, 4], 1.75 - y * 0.13, 0.18, { sides: 4 });
  kit.cylinder(DARK, [5, 8.4, 4], 1.3, 0.25, { sides: 16 });
  for (const [dx, dz] of [
    [-1.3, 0],
    [1.3, 0],
    [0, 1.3],
    [0, -1.3],
  ] as const)
    kit.box(body, [4.7 + dx, 7.6, 3.7 + dz], [5.3 + dx, 9.4, 4.3 + dz]);
  mast(kit, 5, 4, 8.5, 10.4, 1.2);
  rings(kit, [5, 8.6, 4], 2.3);
  block(kit, WHITE, accent, [7.4, 4.8, 9.2, 6.8], LOT, 2);
};

/** A ground station: a great dish on its control block. */
const satelliteDish: Draw = (kit, { body, accent, light }) => {
  lot(kit, 10, 8);
  block(kit, body, accent, [2, 1.2, 8, 5.6], LOT, 3);
  kit.cylinder(STONE, [5, 4.2, 3.4], 0.7, 2, { sides: 10 });
  kit.animate(
    "sweep",
    [5, 6, 3.6],
    (dish) => {
      dish.cylinder(WHITE, [5, 6.4, 3.8], 1, 1.4, { axis: "z", top: 3, sides: 28 });
      dish.torus(accent, [5, 6.4, 4.5], 3, 0.18, { axis: "z" });
      dish.cylinder(PALE, [5, 6.4, 4.45], 2.4, 0.12, { axis: "z", sides: 28 });
      dish.tube(
        DARK,
        [
          [5, 6.4, 4.4],
          [5, 6.4, 6.6],
        ],
        0.11,
      );
      dish.sphere(light, [5, 6.4, 6.6], 0.36, { surface: "glow" });
    },
    { period: 7 },
  );
  person(kit, 8.8, 6.4);
};

/** A call centre with a handset on its roof. */
const deskPhone: Draw = (kit, { body, accent, light }) => {
  lot(kit, 10, 8);
  block(kit, body, accent, [1.2, 1, 8.8, 5.4], LOT, 4.2);
  kit.animate(
    "sweep",
    [5, 5.6, 3.2],
    (set) => {
      set.tube(
        accent,
        [
          [2.4, 5.4, 3.2],
          [2.8, 6.8, 3.2],
          [5, 7.2, 3.2],
          [7.2, 6.8, 3.2],
          [7.6, 5.4, 3.2],
        ],
        0.45,
      );
      for (const x of [2.4, 7.6]) set.box(accent, [x - 0.9, 4.6, 2.4], [x + 0.9, 5.7, 4], { bevel: 0.3 });
    },
    { period: 0.7 },
  );
  lamp(kit, [8.2, 4.9, 5], 0.3, 0.8, light);
  for (const x of [2, 4, 6, 8]) person(kit, x, 6.6, x % 4 ? BLUE : NAVY);
};

/** A junction hub with little houses wired to it. */
const iotHub: Draw = (kit, { body, accent, light }) => {
  lot(kit, 10, 8);
  kit.cylinder(body, [5, 1.8, 4], 1.7, 2.8, { sides: 6 });
  kit.cylinder(accent, [5, 3.4, 4], 2, 0.4, { sides: 6 });
  lamp(kit, [5, 4.1, 4], 0.5, 1.4, light);
  for (const [x, z] of [
    [1.6, 1.6],
    [8.4, 1.6],
    [1.6, 6.4],
    [8.4, 6.4],
  ] as const) {
    block(kit, WHITE, accent, [x - 0.9, z - 0.9, x + 0.9, z + 0.9], LOT, 1.8);
    kit.tube(
      YELLOW,
      [
        [x, 2.1, z],
        [(x + 5) / 2, 3, (z + 4) / 2],
        [5, 3.5, 4],
      ],
      0.08,
    );
  }
  kit.animate(
    "spin",
    [5, 6, 4],
    (orbit) => {
      orbit.torus(accent, [5, 6, 4], 2.2, 0.08);
      for (const dx of [-2.2, 2.2]) orbit.box(light, [4.65 + dx, 5.65, 3.65], [5.35 + dx, 6.35, 4.35]);
    },
    { period: 5 },
  );
};

/** An arcade, lights chasing round its front. */
const gamesConsole: Draw = (kit, { body, accent, light }) => {
  lot(kit, 10, 8);
  block(kit, body, accent, [0.8, 1, 9.2, 5], LOT, 3.6, { lit: 0.5 });
  kit.box(accent, [2, 3.9, 3.6], [8, 7.2, 4.4], { bevel: 0.6 });
  for (const [x0, y0, x1, y1] of [
    [2.8, 5.2, 4.6, 5.8],
    [3.4, 4.6, 4, 6.4],
  ] as const)
    patch(kit, WHITE, front(4.4), x0, y0, x1, y1, 0.14);
  for (const [x, y, c] of [
    [6, 5.5, YELLOW],
    [7, 6, WHITE],
    [6.9, 4.8, light],
  ] as const)
    kit.cylinder(c, [x, y, 4.55], 0.4, 0.3, { axis: "z" });
  for (let i = 0; i < 6; i++) lamp(kit, [1.4 + i * 1.45, 3.3, 5.2], 0.2, 0.6 + (i % 3) * 0.3, i % 2 ? YELLOW : light);
  person(kit, 3, 6.4);
  person(kit, 3.9, 6.8, NAVY);
};

/** A tower going up floor by floor under a crane. */
const printer3d: Draw = (kit, { body, accent, light }) => {
  lot(kit, 10, 8);
  for (let floor = 0; floor < 4; floor++) {
    const y = LOT + floor * 1.2;
    kit.box(floor % 2 ? accent : body, [2.6, y, 2.2], [6.6, y + 1.05, 5.8]);
    windows(kit, front(5.8), 2.8, y + 0.15, 6.4, y + 0.95);
  }
  kit.box(YELLOW, [8, LOT, 2.2], [8.6, 9.2, 2.8]);
  kit.box(YELLOW, [2, 8.6, 2.3], [9.6, 9, 2.7]);
  kit.box(DARK, [8.6, 7.8, 2], [9.6, 8.6, 3]);
  kit.animate(
    "slide",
    [0, 0, 0],
    (trolley) => {
      trolley.box(DARK, [2.6, 8.2, 2.2], [3.6, 8.6, 2.8]);
      trolley.tube(
        DARK,
        [
          [3.1, 8.2, 2.5],
          [3.1, 6.6, 3.6],
        ],
        0.05,
      );
      trolley.box(light, [2.3, 6, 3], [3.9, 6.6, 4.2]);
    },
    { period: 4, by: [3, 0, 0] },
  );
  person(kit, 7.6, 6.4, YELLOW);
};

/** An engraving works: a saw-tooth roof and a beam from its gantry. */
const laserCutter: Draw = (kit, { body, accent, light }) => {
  lot(kit, 10, 8);
  block(kit, body, accent, [0.6, 0.6, 9.4, 3.2], LOT, 3.4);
  for (let i = 0; i < 4; i++)
    kit.slab(
      accent,
      [
        [0.8 + i * 2.15, 3.7],
        [2.8 + i * 2.15, 3.7],
        [0.8 + i * 2.15, 4.9],
      ],
      0.8,
      3,
    );
  kit.box(STONE, [1, LOT, 4], [9, 1.4, 7.2]);
  kit.box(WHITE, [1.5, 1.4, 4.4], [8.5, 1.55, 6.8]);
  for (const x of [1.1, 8.5]) kit.box(accent, [x, 1.4, 4.2], [x + 0.4, 3.4, 4.8]);
  kit.box(DARK, [1.1, 3.2, 4.3], [8.9, 3.6, 4.7]);
  kit.animate(
    "slide",
    [0, 0, 0],
    (head) => {
      head.box(accent, [2, 2.8, 4.2], [3.2, 3.8, 5.6]);
      head.cylinder(light, [2.6, 2.2, 5.2], 0.09, 1.3, { surface: "glow", sides: 6 });
      head.sphere(YELLOW, [2.6, 1.6, 5.2], 0.3, { surface: "glow" });
    },
    { period: 2.5, by: [4.8, 0, 0] },
  );
  stroke(kit, top(1.55), [
    [2.6, 5.2],
    [7.4, 5.2],
    [7.4, 6.4],
    [2.6, 6.4],
    [2.6, 5.2],
  ]);
};

/** A vault: a strong block under a great padlock. */
const vpn: Draw = (kit, { body, accent, light }) => {
  lot(kit, 10, 8);
  kit.box(body, [1.8, LOT, 1.6], [8.2, 5.6, 5.4], { bevel: 0.3 });
  glaze(kit, [1.8, 1.6, 8.2, 5.4], 0.8, 1.8, { lit: 0 });
  roof(kit, accent, STONE, [1.8, 1.6, 8.2, 5.4], 5.6);
  kit.tube(
    STONE,
    [
      [3.6, 4, 5.8],
      [3.6, 6.4, 5.8],
      [5, 7.6, 5.8],
      [6.4, 6.4, 5.8],
      [6.4, 4, 5.8],
    ],
    0.4,
  );
  kit.box(YELLOW, [2.8, 1.8, 5.4], [7.2, 4.6, 6.4], { bevel: 0.4 });
  kit.cylinder(DARK, [5, 3.5, 6.45], 0.55, 0.15, { axis: "z" });
  kit.box(DARK, [4.8, 2.3, 6.35], [5.2, 3.4, 6.5]);
  lamp(kit, [7.6, 6.2, 4.6], 0.3, 1.6, light);
  for (const x of [1, 9]) person(kit, x, 6.6, NAVY);
};

/** A flyover interchange: traffic crossing through it both ways. */
const proxy: Draw = (kit, { body, accent, light }) => {
  lot(kit, 10, 8);
  block(kit, body, accent, [3.6, 0.8, 6.4, 3.4], LOT, 6);
  kit.box(NAVY, [0.3, LOT, 5.4], [9.7, LOT + 0.05, 7.4], { edges: false });
  kit.box(STONE, [0.3, 3, 3.6], [9.7, 3.4, 5]);
  for (const x of [1.4, 8.2]) kit.box(PALE, [x, LOT, 4], [x + 0.5, 3, 4.6]);
  kit.animate("slide", [0, 0, 0], (run) => van(run, accent, 0.4, LOT, 5.8), { period: 3.5, by: [6.6, 0, 0] });
  kit.animate("slide", [0, 0, 0], (run) => van(run, light, 7, 3.4, 3.7), { period: 3, by: [-6.6, 0, 0] });
  mast(kit, 5, 2, 6.3, 8.6, 1.3);
};

/** A road tunnel under a paved embankment. */
const tunnel: Draw = (kit, { body, accent, light }) => {
  lot(kit, 10, 8);
  const arch = (r: number): [number, number][] =>
    Array.from({ length: 13 }, (_, i) => {
      const a = (i / 12) * Math.PI;
      return [4 - Math.cos(a) * r, LOT + Math.sin(a) * r * 1.2];
    });
  kit.slab(body, arch(3.5), 0.8, 6.8, { axis: "x" });
  for (const x of [1.8, 3.6, 5.4]) kit.slab(WHITE, arch(3.6), x, x + 0.35, { axis: "x" });
  kit.slab(accent, arch(3.1), 6.8, 7.4, { axis: "x" });
  kit.slab(DARK, arch(2.3), 7.35, 7.55, { axis: "x" });
  kit.box(NAVY, [7.4, LOT, 2.2], [9.9, LOT + 0.05, 5.8], { edges: false });
  for (let x = 7.7; x < 9.6; x += 0.8) patch(kit, WHITE, top(LOT + 0.05), x, 3.9, x + 0.4, 4.1);
  kit.animate("slide", [0, 0, 0], (run) => van(run, light, 6.2, LOT, 3.4), { period: 3, by: [1.2, 0, 0] });
  for (const z of [1.8, 6.2]) lamp(kit, [7.6, 3.6, z], 0.25, 1.1, light);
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
