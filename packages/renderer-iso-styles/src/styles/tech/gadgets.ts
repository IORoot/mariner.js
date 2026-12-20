/** The newer objects as this style's modules: glossy slabs and pucks on silver pins, with glowing flat icons. */
import { type Kit, placed, type Point } from "../../kit.ts";
import { designed, type Paint } from "../design.ts";
import {
  CYAN,
  DARK,
  type Flat,
  glass,
  lamps,
  MAGENTA,
  onFront,
  onTop,
  puck,
  readout,
  SHELL,
  SILVER,
  slab,
  tray,
  upright,
  WHITE,
  well,
} from "./parts.ts";

type Draw = (kit: Kit, paint: Paint) => void;

/** The white tray on pins that everything sits on. */
const base = (kit: Kit, z0 = 0) => tray(kit, SHELL, 10, 8 - z0 * 2 + 0.6, 1);

/** A dark screen standing up, with something drawn on it. */
const display = (kit: Kit, [x, y, z]: Point, width: number, height: number, draw: (flat: Flat) => void) => {
  upright(kit, DARK, [x - width / 2, y, z - 0.7], [x + width / 2, y + height, z], { r: 0.7, b: 0.3 });
  onFront(kit, [x, y + height / 2, z], draw);
};

const arcs = (kit: Kit, at: Point, radius: number, colour: string, period = 1.6) =>
  kit.animate(
    "throb",
    at,
    (part) =>
      onFront(part, at, (draw) => {
        for (const [i, r] of [radius, radius * 1.5, radius * 2].entries())
          draw.ring(i % 2 ? MAGENTA : colour, 0, 0, r - 0.22, r, i, 0.13, 0.37);
      }),
    { period },
  );

/** A stack of drive modules, each with its light bar. */
const nas: Draw = (kit, { body, accent }) => {
  base(kit);
  for (let i = 0; i < 3; i++) {
    const y = 1 + i * 2;
    slab(kit, i === 2 ? body : SHELL, [1.6, y, 1.6], [8.4, y + 1.7, 6], { r: 0.8, b: 0.3 });
    onFront(kit, [0, y + 0.85, 6], (draw) => {
      for (let k = 0; k < 4; k++) draw.tile(DARK, 2.3 + k * 1.3, -0.5, 3.3 + k * 1.3, 0.5, 0.2, 1);
      draw.dot(i % 2 ? MAGENTA : CYAN, 7.6, 0, 0.24, 2);
    });
  }
  glass(kit, accent, [2.4, 6.9, 2.4], [7.6, 7.4, 5.2]);
  kit.animate("blink", [0, 0, 0], (on) => lamps(on, CYAN, [2.8, 2.1, 6.1], 4, 1.3), { period: 1.4 });
};

/** A puck radiating neon arcs. */
const wifiHotspot: Draw = (kit, { body }) => {
  base(kit);
  puck(kit, SHELL, [5, 1, 4], 3, 1.2);
  puck(kit, body, [5, 2.2, 4], 2.2, 0.8);
  onTop(kit, [5, 3, 4], (draw) => draw.ring(CYAN, 0, 0, 1, 1.35, 1));
  arcs(kit, [5, 4.6, 4], 1.3, body);
  puck(kit, DARK, [5, 3, 4], 0.6, 1.2);
};

/** A link module: a dark face with traffic arrows. */
const modem: Draw = (kit, { body }) => {
  base(kit);
  slab(kit, body, [1.4, 1, 2], [8.6, 3.6, 6], { r: 0.9, b: 0.4 });
  well(kit, DARK, 2.2, 2.8, 7.8, 5.2, 3.6);
  onTop(kit, [5, 3.65, 4], (draw) => {
    draw.path(
      CYAN,
      [
        [-2.2, 0.5],
        [1.4, 0.5],
      ],
      0.3,
      3,
    );
    draw.poly(
      CYAN,
      [
        [1.2, 1],
        [2.3, 0.5],
        [1.2, 0],
      ],
      3,
    );
    draw.path(
      MAGENTA,
      [
        [2.2, -0.6],
        [-1.4, -0.6],
      ],
      0.3,
      3,
    );
    draw.poly(
      MAGENTA,
      [
        [-1.2, -0.1],
        [-2.3, -0.6],
        [-1.2, -1.1],
      ],
      3,
    );
  });
  lamps(kit, body, [2.4, 2.3, 6.05], 6, 0.8);
  for (const x of [2.2, 7.8]) puck(kit, SILVER, [x, 3.6, 2.6], 0.35, 1.6);
};

/** A lens ring on a pedestal. */
const camera: Draw = (kit, { body }) => {
  base(kit);
  puck(kit, SHELL, [5, 1, 4], 2.2, 1);
  puck(kit, SILVER, [5, 2, 4], 0.7, 2);
  kit.animate(
    "sweep",
    [5, 6.4, 4],
    (head) => {
      upright(head, SHELL, [2.4, 4, 2.4], [7.6, 8.8, 5.2], { r: 2, b: 0.6 });
      onFront(head, [5, 6.4, 5.2], (draw) => {
        draw.dot(DARK, 0, 0, 2, 1);
        draw.ring(body, 0, 0, 1.3, 1.7, 2);
        draw.ring(CYAN, 0, 0, 0.7, 1, 3);
        draw.dot(MAGENTA, 0, 0, 0.45, 4);
        draw.dot(WHITE, -0.6, 0.6, 0.22, 5);
      });
    },
    { period: 5 },
  );
};

/** A widescreen panel of readouts on a slim foot. */
const tv: Draw = (kit, { body }) => {
  tray(placed(kit, 1, [0, 0, 2.3]), SHELL, 10, 3.5, 0.8);
  puck(kit, SILVER, [5, 1, 3.8], 0.5, 1.4);
  display(kit, [5, 2.4, 4.2], 9.2, 6, (draw) => readout(draw, 8.2, 5, body));
};

/** A tall phone-like slab of app tiles. */
const tablet: Draw = (kit, { body }) => {
  tray(placed(kit, 1, [0, 0, 2.9]), SHELL, 10, 3.7, 0.8);
  slab(kit, SILVER, [3.2, 1, 3.6], [6.8, 1.6, 5.4], { r: 0.6 });
  display(kit, [5, 1.6, 4.8], 5.4, 7.8, (draw) => {
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 3; col++) {
        const [u, v] = [-2 + col * 1.45, -3 + row * 1.6];
        draw.tile([body, CYAN, MAGENTA, WHITE][(row * 3 + col) % 4]!, u, v, u + 1.1, v + 1.1, 0.3, 1);
      }
    }
    draw.rect(WHITE, -2, 3.3, 0, 3.5, 1);
  });
};

/** A glowing glass orb in a socket ring. */
const lightbulb: Draw = (kit, { body, light }) => {
  base(kit);
  for (let i = 0; i < 3; i++) puck(kit, i === 1 ? body : SILVER, [5, 1 + i * 0.55, 4], 1.6, 0.45, { b: 0.15 });
  kit.sphere(light, [5, 5, 4], 2.2, { surface: "glow", detail: 4 });
  onFront(kit, [5, 5, 6.2], (draw) =>
    draw.path(
      body,
      [
        [-1, -0.4],
        [-0.5, 0.5],
        [0, -0.3],
        [0.5, 0.5],
        [1, -0.4],
      ],
      0.24,
      1,
    ),
  );
  kit.animate(
    "spin",
    [5, 5, 4],
    (halo) => {
      halo.torus(body, [5, 5, 4], 3, 0.14, { surface: "glow" });
      halo.sphere(MAGENTA, [8, 5, 4], 0.35, { surface: "glow" });
    },
    { period: 3 },
  );
};

/** A bus bar of round sockets. */
const powerStrip: Draw = (kit, { body }) => {
  tray(placed(kit, 1, [0, 0, 2.2]), SHELL, 10, 4.2, 0.8);
  slab(kit, body, [0.6, 0.6, 2.6], [9.4, 2.2, 5.4], { r: 1.2, b: 0.4 });
  for (let i = 0; i < 4; i++) {
    const x = 1.9 + i * 2.1;
    puck(kit, SHELL, [x, 2.2, 4], 0.85, 0.35, { b: 0.12 });
    onTop(kit, [x, 2.55, 4], (draw) => {
      for (const u of [-0.3, 0.3]) draw.dot(DARK, u, 0, 0.16, 1);
      draw.ring(i % 2 ? MAGENTA : CYAN, 0, 0, 0.62, 0.74, 1);
    });
  }
  kit.animate("blink", [0, 0, 0], (on) => lamps(on, CYAN, [1.4, 1.4, 5.45], 8, 1), { period: 1.6 });
};

/** A speaker column with neon cones. */
const speaker: Draw = (kit, { body }) => {
  base(kit);
  upright(kit, SHELL, [2.6, 1, 2.4], [7.4, 9.6, 5.4], { r: 1.6, b: 0.5 });
  for (const [y, r] of [
    [3.6, 1.7],
    [7.2, 1.1],
  ] as const) {
    onFront(kit, [5, y, 5.4], (draw) => {
      draw.dot(DARK, 0, 0, r, 1);
      draw.ring(body, 0, 0, r * 0.55, r * 0.75, 2);
      draw.dot(CYAN, 0, 0, r * 0.3, 3);
    });
    kit.animate(
      "throb",
      [5, y, 5.6],
      (wave) => onFront(wave, [5, y, 5.6], (draw) => draw.ring(MAGENTA, 0, 0, r * 1.1, r * 1.2, 1)),
      { period: 0.9 },
    );
  }
};

/** A flat disc with concentric neon rings. */
const accessPoint: Draw = (kit, { body }) => {
  base(kit);
  puck(kit, SILVER, [5, 1, 4], 1.2, 1.4);
  puck(kit, SHELL, [5, 2.4, 4], 3.6, 1.2, { b: 0.6 });
  onTop(kit, [5, 3.6, 4], (draw) => {
    draw.dot(body, 0, 0, 1.2, 1);
    draw.ring(CYAN, 0, 0, 1.9, 2.15, 1);
    draw.ring(MAGENTA, 0, 0, 2.7, 2.9, 1);
  });
  kit.animate(
    "throb",
    [5, 5.4, 4],
    (rings) => {
      for (const r of [1.6, 2.5]) rings.torus(body, [5, 5.4, 4], r, 0.13, { surface: "glow" });
    },
    { period: 1.7 },
  );
};

/** A port block with looping light cables. */
const patchPanel: Draw = (kit, { body }) => {
  base(kit);
  upright(kit, body, [0.8, 1, 2.6], [9.2, 5.6, 4.6], { r: 0.8, b: 0.35 });
  onFront(kit, [0, 0, 4.6], (draw) => {
    for (let i = 0; i < 5; i++) {
      const u = 1.6 + i * 1.5;
      draw.tile(DARK, u, 2, u + 1, 3, 0.2, 1);
      draw.tile(DARK, u, 3.8, u + 1, 4.8, 0.2, 1);
      draw.dot(i % 2 ? MAGENTA : CYAN, u + 0.5, 4.3, 0.2, 2);
    }
  });
  for (const [a, b, colour] of [
    [2.1, 5.1, CYAN],
    [3.6, 8.1, MAGENTA],
    [6.6, 8.1, WHITE],
  ] as const) {
    kit.tube(
      colour,
      [
        [a, 2.5, 4.7],
        [a, 1.8, 6],
        [(a + b) / 2, 1.2, 6.6],
        [b, 1.8, 6],
        [b, 2.5, 4.7],
      ],
      0.18,
      { surface: "glow" },
    );
  }
};

/** A battery module with a glowing charge stack. */
const ups: Draw = (kit, { body }) => {
  base(kit);
  slab(kit, SHELL, [2.2, 1, 1.8], [7.8, 8, 5.8], { r: 1.2, b: 0.5 });
  onFront(kit, [5, 4.4, 5.8], (draw) => {
    draw.tile(DARK, -2.1, -2.6, 2.1, 2.6, 0.5, 1);
    for (let i = 0; i < 3; i++) draw.tile(i === 2 ? MAGENTA : body, -1.5, -2 + i * 1.1, 1.5, -1.2 + i * 1.1, 0.2, 2);
  });
  kit.animate(
    "blink",
    [0, 0, 0],
    (on) => onFront(on, [5, 5.9, 5.85], (draw) => draw.tile(CYAN, -1.5, -0.2, 1.5, 0.6, 0.2, 3)),
    { period: 1.2 },
  );
  onTop(kit, [5, 8, 3.8], (draw) =>
    draw.poly(
      body,
      [
        [0.3, 1.4],
        [-0.9, -0.1],
        [-0.1, -0.1],
        [-0.3, -1.4],
        [0.9, 0.2],
        [0.1, 0.2],
      ],
      1,
    ),
  );
  for (const x of [3.2, 6.8]) puck(kit, SILVER, [x, 8, 2.6], 0.45, 0.7);
};

/** A print module feeding a clean sheet. */
const printer: Draw = (kit, { body, accent }) => {
  base(kit);
  slab(kit, SHELL, [1.4, 1, 1.8], [8.6, 4.6, 5.4], { r: 1, b: 0.5 });
  glass(kit, accent, [2, 4.6, 2.2], [8, 5.2, 4.8]);
  slab(kit, WHITE, [3, 5.2, 2.2], [7, 9, 2.6], { r: 0.1, b: 0.08 });
  onFront(kit, [5, 7.2, 2.6], (draw) => {
    for (let i = 0; i < 4; i++) draw.rect(i ? SILVER : body, -1.5, 0.8 - i * 0.6, 1.5 - (i % 2), 1.05 - i * 0.6, 1);
  });
  onFront(kit, [5, 2.3, 5.4], (draw) => draw.tile(DARK, -2.6, -0.3, 2.6, 0.3, 0.3, 1));
  kit.animate("slide", [0, 0, 0], (sheet) => slab(sheet, WHITE, [3, 2, 5.2], [7, 2.2, 6.8], { r: 0.1, b: 0.05 }), {
    period: 2.2,
    by: [0, -0.4, 0.8],
  });
  lamps(kit, body, [6.6, 3.8, 5.45], 3);
};

/** A mast with neon broadcast rings. */
const cellTower: Draw = (kit, { body }) => {
  base(kit);
  puck(kit, SHELL, [5, 1, 4], 2.2, 1);
  puck(kit, SILVER, [5, 2, 4], 0.7, 6, { top: 0.35 });
  for (const y of [3.6, 5.4]) puck(kit, body, [5, y, 4], 1.1, 0.4, { b: 0.12 });
  kit.sphere(MAGENTA, [5, 8.6, 4], 0.8, { surface: "glow" });
  arcs(kit, [5, 8.2, 4.1], 1.3, CYAN);
  kit.animate("throb", [5, 8.6, 4], (ring) => ring.torus(body, [5, 8.6, 4], 2, 0.12, { surface: "glow" }), {
    period: 1.6,
  });
};

/** A dish of glass on a silver yoke. */
const satelliteDish: Draw = (kit, { body }) => {
  base(kit);
  puck(kit, SHELL, [5, 1, 4], 2.4, 1.2);
  puck(kit, SILVER, [5, 2.2, 4], 0.6, 2);
  kit.animate(
    "sweep",
    [5, 6.4, 4],
    (dish) => {
      dish.cylinder(SHELL, [5, 6.6, 4], 1.4, 1.6, { axis: "z", top: 3.3, sides: 40 });
      onFront(dish, [5, 6.6, 4.82], (draw) => {
        draw.dot(body, 0, 0, 2.8, 0);
        draw.ring(CYAN, 0, 0, 1.8, 2, 1);
        draw.ring(MAGENTA, 0, 0, 0.9, 1.1, 1);
      });
      dish.cylinder(SILVER, [5, 6.6, 5.9], 0.14, 2.2, { axis: "z", sides: 8 });
      dish.sphere(MAGENTA, [5, 6.6, 7], 0.45, { surface: "glow" });
    },
    { period: 7 },
  );
};

/** A call console with a floating handset. */
const deskPhone: Draw = (kit, { body }) => {
  base(kit);
  slab(kit, SHELL, [1.4, 1, 1.8], [8.6, 3, 6.2], { r: 1, b: 0.5 });
  well(kit, DARK, 4.4, 2.4, 7.9, 3.6, 3);
  onTop(kit, [0, 3.05, 0], (draw) => {
    draw.path(
      CYAN,
      [
        [4.8, -3],
        [5.6, -3],
        [6, -2.6],
        [6.6, -3.4],
        [7, -3],
        [7.5, -3],
      ],
      0.14,
      3,
    );
    for (let row = 0; row < 3; row++)
      for (let col = 0; col < 3; col++)
        draw.tile(
          row === 2 && col === 2 ? MAGENTA : body,
          4.6 + col * 1.1,
          -4.6 - row * 0.55,
          5.4 + col * 1.1,
          -4.2 - row * 0.55,
          0.15,
          1,
        );
  });
  kit.animate(
    "bob",
    [2.8, 4.6, 4],
    (set) => {
      slab(set, body, [2, 4.2, 2], [3.6, 5.2, 6], { r: 0.8, b: 0.4 });
      for (const z of [2.6, 5.4]) puck(set, DARK, [2.8, 3.7, z], 0.7, 0.5);
    },
    { period: 1.2 },
  );
};

/** A core with device tiles orbiting. */
const iotHub: Draw = (kit, { body }) => {
  base(kit);
  puck(kit, SHELL, [5, 1, 4], 2, 2);
  onTop(kit, [5, 3, 4], (draw) => draw.ring(CYAN, 0, 0, 1.1, 1.4, 1));
  kit.sphere(body, [5, 4.8, 4], 1.3, { surface: "glow", detail: 4 });
  kit.animate(
    "spin",
    [5, 4.8, 4],
    (orbit) => {
      orbit.torus(SILVER, [5, 4.8, 4], 3.4, 0.08);
      for (let i = 0; i < 4; i++) {
        const [x, z] = [5 + Math.cos(i * 1.571) * 3.4, 4 + Math.sin(i * 1.571) * 3.4];
        slab(orbit, i % 2 ? SHELL : body, [x - 0.65, 4.4, z - 0.65], [x + 0.65, 5.4, z + 0.65], { r: 0.35, b: 0.2 });
        onTop(orbit, [x, 5.4, z], (draw) => draw.dot(i % 2 ? MAGENTA : CYAN, 0, 0, 0.3, 1));
      }
    },
    { period: 7 },
  );
};

/** A game pad floating over its console. */
const gamesConsole: Draw = (kit, { body }) => {
  base(kit);
  slab(kit, SHELL, [2, 1, 1.6], [8, 2.6, 4.6], { r: 1, b: 0.5 });
  lamps(kit, body, [2.8, 1.8, 4.65], 4);
  kit.animate(
    "bob",
    [5, 5.4, 4.6],
    (pad) => {
      upright(pad, body, [1.4, 3.8, 4.2], [8.6, 7.6, 5.4], { r: 1.8, b: 0.5 });
      onFront(pad, [5, 5.7, 5.4], (draw) => {
        draw.rect(WHITE, -2.8, -0.22, -1.2, 0.22, 1);
        draw.rect(WHITE, -2.22, -0.8, -1.78, 0.8, 1);
        draw.dot(CYAN, 1.5, 0, 0.4, 1);
        draw.dot(MAGENTA, 2.4, 0.7, 0.4, 1);
        draw.dot(WHITE, 2.4, -0.7, 0.4, 1);
        draw.tile(DARK, -0.7, -0.2, 0.7, 0.2, 0.2, 1);
      });
    },
    { period: 2.4 },
  );
};

/** A print bed building a glass form layer by layer. */
const printer3d: Draw = (kit, { body, accent }) => {
  base(kit);
  slab(kit, SHELL, [1.6, 1, 1.6], [8.4, 2.4, 6.4], { r: 1, b: 0.5 });
  for (let i = 0; i < 4; i++)
    glass(
      kit,
      i % 2 ? accent : body,
      [3.2 + i * 0.35, 2.4 + i * 0.7, 2.6 + i * 0.25],
      [6.8 - i * 0.35, 3.05 + i * 0.7, 5.4 - i * 0.25],
    );
  for (const x of [1.8, 7.6]) upright(kit, SILVER, [x, 2.4, 3.6], [x + 0.6, 8.6, 4.4], { r: 0.2, b: 0.15 });
  slab(kit, SHELL, [1.6, 8.6, 3.4], [8.4, 9.6, 4.6], { r: 0.5, b: 0.3 });
  kit.animate(
    "slide",
    [0, 0, 0],
    (head) => {
      slab(head, DARK, [3, 7, 3.2], [4.8, 8.4, 4.8], { r: 0.4, b: 0.2 });
      puck(head, SILVER, [3.9, 6.3, 4], 0.3, 0.7, { top: 0.6 });
      head.sphere(MAGENTA, [3.9, 6, 4], 0.3, { surface: "glow" });
    },
    { period: 3, by: [2.2, 0, 0] },
  );
};

/** A cutting bed with a neon beam. */
const laserCutter: Draw = (kit, { body }) => {
  base(kit);
  slab(kit, SHELL, [0.8, 1, 1.2], [9.2, 2.8, 6.8], { r: 1, b: 0.5 });
  well(kit, DARK, 1.8, 2.4, 8.2, 6.2, 2.8);
  onTop(kit, [0, 2.85, 0], (draw) =>
    draw.path(
      MAGENTA,
      [
        [3, -5.4],
        [3, -3.2],
        [7, -3.2],
        [7, -5.4],
        [3, -5.4],
      ],
      0.18,
      3,
    ),
  );
  for (const x of [1, 8.4]) upright(kit, SILVER, [x, 2.8, 2.2], [x + 0.6, 5.8, 3], { r: 0.2, b: 0.15 });
  slab(kit, body, [1, 5.4, 2], [9, 6.2, 3.2], { r: 0.4, b: 0.3 });
  kit.animate(
    "slide",
    [0, 0, 0],
    (head) => {
      slab(head, SHELL, [2.2, 4.8, 2.8], [3.8, 6.4, 5], { r: 0.6, b: 0.3 });
      head.cylinder(CYAN, [3, 3.8, 4.2], 0.11, 2, { surface: "glow", sides: 6 });
      head.sphere(CYAN, [3, 2.9, 4.2], 0.35, { surface: "glow" });
    },
    { period: 2.6, by: [4, 0, 0] },
  );
};

/** A shield with a padlock on it. */
const vpn: Draw = (kit, { body }) => {
  base(kit);
  const shield = (r: number): [number, number][] => [
    [-r, r],
    [r, r],
    [r, -r * 0.2],
    [0, -r * 1.25],
    [-r, -r * 0.2],
  ];
  kit.slab(
    SHELL,
    shield(3.3).map(([u, v]) => [u + 5, v + 5.4]),
    3,
    4.2,
  );
  onFront(kit, [5, 5.4, 4.2], (draw) => {
    draw.poly(body, shield(2.7), 1);
    draw.ring(WHITE, 0, 0.5, 0.75, 1.15, 2, 0, 0.5);
    draw.tile(WHITE, -1.4, -1.5, 1.4, 0.55, 0.35, 3);
    draw.dot(DARK, 0, -0.35, 0.35, 4);
  });
  kit.animate(
    "spin",
    [5, 4, 3.6],
    (orbit) => {
      orbit.torus(body, [5, 4, 3.6], 4, 0.09, { surface: "glow" });
      orbit.sphere(CYAN, [9, 4, 3.6], 0.4, { surface: "glow" });
      orbit.sphere(MAGENTA, [1, 4, 3.6], 0.4, { surface: "glow" });
    },
    { period: 4 },
  );
};

/** A relay block with packets passing both ways. */
const proxy: Draw = (kit, { body, accent }) => {
  base(kit);
  slab(kit, SHELL, [3, 1, 2], [7, 5, 5.4], { r: 1.2, b: 0.5 });
  glass(kit, accent, [3.6, 5, 2.6], [6.4, 5.6, 4.8]);
  onFront(kit, [5, 3, 5.4], (draw) => {
    draw.ring(body, 0, 0, 1, 1.35, 1);
    draw.dot(body, 0, 0, 0.55, 1);
  });
  for (const [y, way, colour] of [
    [7, 1, CYAN],
    [8.6, -1, MAGENTA],
  ] as const) {
    kit.animate(
      "slide",
      [0, 0, 0],
      (packet) => {
        const x = way > 0 ? 1 : 7.8;
        slab(packet, colour, [x, y, 3.2], [x + 1.2, y + 1, 4.4], { r: 0.3, b: 0.2, surface: "glow" });
      },
      { period: 2.4, by: [way * 6.8, 0, 0] },
    );
    kit.tube(
      SILVER,
      [
        [0.6, y - 0.3, 3.8],
        [9.4, y - 0.3, 3.8],
      ],
      0.12,
    );
  }
};

/** A ringed conduit with light running through. */
const tunnel: Draw = (kit, { body }) => {
  base(kit);
  for (const x of [1.4, 8]) slab(kit, SILVER, [x, 1, 2.6], [x + 0.6, 2, 5.4], { r: 0.2 });
  kit.cylinder(body, [5, 4.2, 4], 2, 8.4, { axis: "x", sides: 36 });
  for (const x of [1, 3.6, 6.4, 9]) kit.cylinder(SHELL, [x, 4.2, 4], 2.6, 0.9, { axis: "x", sides: 36 });
  kit.cylinder(DARK, [9.5, 4.2, 4], 1.9, 0.12, { axis: "x", sides: 36 });
  kit.cylinder(CYAN, [9.58, 4.2, 4], 0.9, 0.08, { axis: "x", sides: 36, surface: "glow" });
  kit.animate(
    "slide",
    [0, 0, 0],
    (pulse) => pulse.torus(MAGENTA, [1.8, 4.2, 4], 2.15, 0.16, { axis: "x", surface: "glow" }),
    { period: 1.5, by: [6.4, 0, 0] },
  );
  lamps(kit, body, [2.6, 1.2, 7.45], 6, 0.9);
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
