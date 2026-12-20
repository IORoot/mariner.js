/** The newer objects as this style's symbols: one plain solid apiece, with a bold white glyph. */
import type { Kit, Point } from "../../kit.ts";
import { designed, type Paint } from "../design.ts";
import {
  arrow,
  body as block,
  circle,
  DARK,
  front,
  MID,
  type Outline,
  rect,
  rounded,
  shadow,
  stroke,
  top,
  WHITE,
} from "./parts.ts";

type Draw = (kit: Kit, paint: Paint) => void;

/** An arc of a circle as a thick stroke, its turns fractions of a circle. */
const arc = (
  kit: Kit,
  z: number,
  x: number,
  y: number,
  radius: number,
  from: number,
  to: number,
  width = 0.42,
  colour = WHITE,
) => {
  const at = (i: number) => {
    const a = (from + ((to - from) * i) / 10) * Math.PI * 2;
    return [x + Math.cos(a) * radius, y + Math.sin(a) * radius] as const;
  };
  for (let i = 0; i < 10; i++) front(kit, colour, z, stroke(at(i), at(i + 1), width));
};

/** The Wi-Fi sign: a dot and two arcs over it. */
const signal = (kit: Kit, z: number, x: number, y: number, size = 1, colour = WHITE, period = 0) => {
  front(kit, colour, z, circle(x, y, 0.45 * size));
  const rings = (part: Kit) => {
    for (const r of [1.3, 2.3]) arc(part, z, x, y, r * size, 0.13, 0.37, 0.5 * size, colour);
  };
  if (period) kit.animate("throb", [x, y, z], rings, { period });
  else rings(kit);
};

/** A tile standing up, for a symbol to go on. */
const sign = (kit: Kit, colour: string, x0: number, y0: number, x1: number, y1: number, z0 = 3, z1 = 4.8) => {
  shadow(kit, x0, z0, x1, z1);
  kit.slab(colour, rounded(x0, y0, x1, y1, 0.9), z0, z1);
};

/** A drum with its lid. */
const puck = (kit: Kit, colour: string, radius: number, y0: number, y1: number) => {
  shadow(kit, 5 - radius, 4 - radius, 5 + radius, 4 + radius, radius);
  kit.cylinder(colour, [5, (y0 + y1) / 2, 4], radius, y1 - y0, { sides: 48 });
};

const blink = (kit: Kit, z: number, x: number, y: number, colour: string, radius = 0.3, period = 2) =>
  kit.animate("blink", [x, y, z], (lamp) => front(lamp, colour, z + 0.05, circle(x, y, radius), 0.12), { period });

const nas: Draw = (kit, { body, accent, light }) => {
  for (let i = 0; i < 2; i++) {
    const y = i * 3.2;
    block(kit, i ? accent : body, 0.8, y + 0.1, 1.4, 9.2, y + 3, 6);
    for (let k = 0; k < 3; k++) front(kit, WHITE, 6, rounded(1.5 + k * 2.1, y + 0.7, 3.1 + k * 2.1, y + 2.4, 0.25));
    for (let k = 0; k < 3; k++) front(kit, DARK, 6.1, rect(1.9 + k * 2.1, y + 1.7, 2.7 + k * 2.1, y + 2));
    blink(kit, 6, 8.5, y + 1.55, light, 0.35, 1.4 + i);
  }
  top(kit, WHITE, 6.2, rect(2, 2.6, 8, 3.2));
};

const wifiHotspot: Draw = (kit, { body, accent }) => {
  sign(kit, body, 1.4, 1.6, 8.6, 8.8);
  signal(kit, 4.8, 5, 3.4, 1.35, WHITE, 1.8);
  block(kit, accent, 2.4, 0, 2.6, 7.6, 1.6, 5.4);
};

const modem: Draw = (kit, { body, light }) => {
  block(kit, body, 0.8, 0, 1.6, 9.2, 3.8, 6);
  front(kit, WHITE, 6, arrow([2.2, 2.6], [7.8, 2.6], 0.5));
  front(kit, WHITE, 6, arrow([7.8, 1.2], [2.2, 1.2], 0.5));
  for (const x of [1.4, 8.4]) kit.box(DARK, [x - 0.2, 3.8, 2], [x + 0.2, 7, 2.4]);
  for (let i = 0; i < 4; i++) {
    kit.animate("blink", [3 + i * 1.3, 3.8, 4], (lamp) => top(lamp, light, 3.8, circle(3 + i * 1.3, 4, 0.35), 0.2), {
      period: 0.9 + i * 0.4,
    });
  }
};

const camera: Draw = (kit, { body, accent, light }) => {
  shadow(kit, 2, 2.4, 8, 5.6);
  block(kit, accent, 3, 0, 3, 7, 0.8, 5);
  kit.box(DARK, [4.6, 0.8, 3.6], [5.4, 3, 4.4]);
  kit.animate(
    "sweep",
    [5, 5.2, 4],
    (head) => {
      head.box(body, [2.2, 2.8, 2.6], [7.8, 7.6, 5], { bevel: 0.8 });
      front(head, WHITE, 5, circle(5, 5.2, 1.9));
      front(head, DARK, 5.1, circle(5, 5.2, 1.25));
      front(head, WHITE, 5.2, circle(4.5, 5.7, 0.38));
      blink(head, 5, 7, 6.8, light, 0.32);
    },
    { period: 5 },
  );
};

const tv: Draw = (kit, { body, light }) => {
  sign(kit, DARK, 0.3, 2, 9.7, 8.8, 3.2, 4.4);
  front(kit, body, 4.4, rect(0.9, 2.6, 9.1, 8.2));
  front(kit, WHITE, 4.5, [
    [3.9, 3.8],
    [6.8, 5.4],
    [3.9, 7],
  ]);
  block(kit, DARK, 3, 0, 3, 7, 0.6, 5);
  kit.box(DARK, [4.5, 0.5, 3.5], [5.5, 2, 4.1]);
  blink(kit, 4.4, 8.6, 2.3, light, 0.18);
};

const tablet: Draw = (kit, { body, accent, light }) => {
  sign(kit, DARK, 2, 0.2, 8, 9.4, 3.6, 4.8);
  front(kit, body, 4.8, rect(2.6, 1.4, 7.4, 8.6));
  for (let row = 0; row < 3; row++)
    for (let col = 0; col < 2; col++)
      front(
        kit,
        (row + col) % 2 ? accent : WHITE,
        4.9,
        rounded(3.1 + col * 2.2, 2 + row * 2.2, 4.7 + col * 2.2, 3.6 + row * 2.2, 0.35),
      );
  blink(kit, 4.8, 5, 0.8, light, 0.28);
};

const lightbulb: Draw = (kit, { body, light }) => {
  shadow(kit, 2.4, 2, 7.6, 6, 1.6);
  for (const y of [0, 0.9, 1.8]) kit.cylinder(DARK, [5, y + 0.4, 4], 1.3, 0.75, { sides: 24 });
  kit.cylinder(body, [5, 3.3, 4], 1.4, 1.4, { top: 2.2, sides: 32 });
  kit.sphere(light, [5, 6.2, 4], 2.9, { surface: "glow", detail: 4 });
  front(kit, WHITE, 6.9, stroke([4, 5.4], [5, 6.8], 0.4));
  front(kit, WHITE, 6.9, stroke([5, 6.8], [6, 5.4], 0.4));
  kit.animate(
    "blink",
    [5, 6.2, 4],
    (rays) => {
      for (const a of [0.15, 0.5, 0.85])
        front(
          rays,
          light,
          4,
          stroke(
            [5 - Math.cos(a * Math.PI) * 3.4, 6.2 + Math.sin(a * Math.PI) * 3.4],
            [5 - Math.cos(a * Math.PI) * 4.6, 6.2 + Math.sin(a * Math.PI) * 4.6],
            0.45,
          ),
        );
    },
    { period: 2.4 },
  );
};

const powerStrip: Draw = (kit, { body, accent, light }) => {
  block(kit, body, 0.2, 0, 2.5, 9.8, 2.2, 5.5);
  for (let i = 0; i < 3; i++) {
    const x = 1.8 + i * 2.5;
    top(kit, WHITE, 2.2, circle(x, 4, 1));
    for (const dx of [-0.38, 0.38]) top(kit, DARK, 2.3, circle(x + dx, 4, 0.2));
  }
  top(kit, accent, 2.2, rect(8.4, 3.2, 9.4, 4.8));
  blink(kit, 5.5, 8.9, 1.1, light, 0.35);
  kit.tube(
    DARK,
    [
      [0.2, 1.1, 4],
      [0, 1.1, 5.6],
      [1.2, 0.4, 6.4],
      [3, 0.3, 6.4],
    ],
    0.25,
  );
};

const speaker: Draw = (kit, { body, accent, light }) => {
  block(kit, body, 2.2, 0, 2, 7.8, 9.4, 5.8);
  for (const [y, r] of [
    [3.2, 2.1],
    [7.1, 1.3],
  ] as const) {
    front(kit, WHITE, 5.8, circle(5, y, r));
    front(kit, DARK, 5.9, circle(5, y, r * 0.68));
    kit.animate("throb", [5, y, 6], (cone) => front(cone, accent, 6.05, circle(5, y, r * 0.3)), { period: 0.8 });
  }
  blink(kit, 5.8, 7, 9, light, 0.22);
};

const accessPoint: Draw = (kit, { body, accent, light }) => {
  puck(kit, body, 3.9, 0, 2.2);
  top(kit, WHITE, 2.2, circle(5, 4, 2.7));
  top(kit, body, 2.3, circle(5, 4, 2));
  top(kit, WHITE, 2.4, circle(5, 4, 1.1));
  blink(kit, 7.9, 5, 1.1, light, 0.35, 1.4);
  kit.animate(
    "throb",
    [5, 4.4, 4],
    (rings) => {
      for (const r of [2, 3.2]) rings.torus(accent, [5, 4.4, 4], r, 0.2);
    },
    { period: 1.8 },
  );
};

const patchPanel: Draw = (kit, { body, accent, light }) => {
  block(kit, body, 0.2, 0, 2.6, 9.8, 6, 4.8);
  for (let i = 0; i < 4; i++) {
    const x = 1.1 + i * 2.15;
    front(kit, WHITE, 4.8, rect(x, 2.4, x + 1.5, 4.2));
    front(kit, DARK, 4.9, rect(x + 0.25, 2.9, x + 1.25, 3.9));
    blink(kit, 4.8, x + 0.75, 5.1, light, 0.3, 0.9 + i * 0.4);
  }
  for (const [a, b, colour] of [
    [1.85, 6.15, accent],
    [4, 8.3, WHITE],
  ] as const) {
    kit.tube(
      colour,
      [
        [a, 2.8, 5],
        [a, 1.4, 6.2],
        [(a + b) / 2, 0.6, 6.8],
        [b, 1.4, 6.2],
        [b, 2.8, 5],
      ],
      0.28,
    );
  }
};

const ups: Draw = (kit, { body, accent, light }) => {
  block(kit, body, 2, 0, 1.8, 8, 8.6, 5.8);
  kit.box(DARK, [3.8, 8.6, 3], [6.2, 9.3, 4.6]);
  front(kit, WHITE, 5.8, rounded(3, 1.2, 7, 7.4, 0.5));
  front(kit, accent, 5.9, [
    [5.5, 6.8],
    [3.7, 4],
    [4.9, 4],
    [4.4, 1.9],
    [6.3, 4.8],
    [5.1, 4.8],
  ]);
  blink(kit, 5.8, 7.4, 8, light, 0.3, 1.2);
};

const printer: Draw = (kit, { body, accent, light }) => {
  block(kit, body, 0.8, 0, 1.6, 9.2, 4.6, 6);
  kit.box(WHITE, [2.6, 4.6, 2.2], [7.4, 8.6, 2.8]);
  for (let i = 0; i < 3; i++) front(kit, MID, 2.8, rect(3.3, 7.4 - i * 0.9, 6.7 - (i % 2), 7.8 - i * 0.9));
  front(kit, DARK, 6, rect(2.2, 1.8, 7.8, 2.6));
  kit.animate("slide", [0, 0, 0], (sheet) => sheet.box(WHITE, [2.8, 1.9, 5.8], [7.2, 2.15, 7]), {
    period: 2.2,
    by: [0, -0.6, 0.6],
  });
  top(kit, accent, 4.6, rect(1.6, 4, 8.4, 5.4));
  blink(kit, 6, 8.4, 3.6, light);
};

const cellTower: Draw = (kit, { body, accent }) => {
  shadow(kit, 2.6, 2.6, 7.4, 5.4);
  for (const way of [-1, 1]) front(kit, body, 3.8, stroke([5 + way * 2.4, 0], [5 + way * 0.25, 7.4], 0.75), 0.7);
  for (const [y, w] of [
    [2.2, 1.7],
    [4.4, 1.05],
  ] as const)
    front(kit, body, 3.8, rect(5 - w, y, 5 + w, y + 0.5), 0.6);
  kit.sphere(accent, [5, 7.8, 4.1], 0.9, { detail: 3 });
  kit.animate(
    "throb",
    [5, 7.8, 4],
    (waves) => {
      for (const r of [2, 3.1])
        for (const [from, to] of [
          [0.89, 1.11],
          [0.39, 0.61],
        ] as const)
          arc(waves, 4, 5, 7.8, r, from, to, 0.55, accent);
    },
    { period: 1.6 },
  );
};

const satelliteDish: Draw = (kit, { body, accent, light }) => {
  shadow(kit, 2.4, 2.4, 7.6, 5.6);
  block(kit, DARK, 3, 0, 3, 7, 0.8, 5);
  kit.box(DARK, [4.6, 0.8, 3.6], [5.4, 3.6, 4.4]);
  kit.animate(
    "sweep",
    [5, 5.8, 4],
    (dish) => {
      dish.cylinder(body, [5, 5.8, 4.2], 1.6, 1.4, { axis: "z", top: 3.7, sides: 48 });
      front(dish, WHITE, 4.9, circle(5, 5.8, 3));
      front(dish, body, 5, circle(5, 5.8, 2.2));
      dish.tube(
        DARK,
        [
          [5, 5.8, 5],
          [5, 5.8, 6.8],
        ],
        0.2,
      );
      dish.sphere(accent, [5, 5.8, 6.9], 0.65);
      blink(dish, 7.5, 5, 5.8, light, 0.25);
    },
    { period: 7 },
  );
};

const deskPhone: Draw = (kit, { body, accent, light }) => {
  block(kit, body, 1, 0, 1.6, 9, 2.8, 6.4);
  for (let row = 0; row < 3; row++)
    for (let col = 0; col < 3; col++)
      top(kit, WHITE, 2.8, rect(4.4 + col * 1.4, 2.6 + row * 1.2, 5.4 + col * 1.4, 3.4 + row * 1.2));
  kit.animate(
    "bob",
    [2.6, 4, 4],
    (set) => {
      set.box(accent, [1.8, 3.6, 1.8], [3.4, 4.5, 6.2], { bevel: 0.4 });
      for (const z of [2.5, 5.5]) set.cylinder(accent, [2.6, 3.5, z], 1, 0.9, { sides: 32 });
    },
    { period: 1 },
  );
  blink(kit, 6.4, 7.8, 1.4, light, 0.35, 0.8);
};

const iotHub: Draw = (kit, { body, accent, light }) => {
  puck(kit, body, 2.4, 0, 2.4);
  const spots = [
    [1.2, 1.4],
    [8.8, 1.4],
    [1.2, 6.6],
    [8.8, 6.6],
  ] as const;
  for (const [x, z] of spots) {
    kit.tube(
      WHITE,
      [
        [5, 1.2, 4],
        [x, 1.2, z],
      ],
      0.22,
    );
    kit.cylinder(accent, [x, 0.9, z], 0.85, 1.8, { sides: 24 });
  }
  top(kit, WHITE, 2.4, circle(5, 4, 1.3));
  kit.animate("blink", [5, 3, 4], (lamp) => top(lamp, light, 2.5, circle(5, 4, 0.6), 0.2), { period: 1.4 });
};

const gamesConsole: Draw = (kit, { body, accent, light }) => {
  const pad: Outline = [
    [0.6, 1.6],
    [2.2, 0.8],
    [3.6, 2.6],
    [6.4, 2.6],
    [7.8, 0.8],
    [9.4, 1.6],
    [8.8, 6.2],
    [7.2, 7.2],
    [2.8, 7.2],
    [1.2, 6.2],
  ];
  shadow(kit, 0.8, 3, 9.2, 5);
  kit.slab(body, pad, 3, 4.8);
  front(kit, WHITE, 4.8, rect(2, 4.5, 4.4, 5.3));
  front(kit, WHITE, 4.8, rect(2.8, 3.7, 3.6, 6.1));
  for (const [x, y, c] of [
    [6.3, 4.9, WHITE],
    [7.6, 5.7, light],
    [7.6, 4.1, accent],
  ] as const)
    front(kit, c, 4.8, circle(x, y, 0.55));
  blink(kit, 4.8, 5, 6.4, light, 0.3);
};

const printer3d: Draw = (kit, { body, accent, light }) => {
  block(kit, body, 1, 0, 1.6, 9, 1.6, 6.4);
  for (const x of [1.2, 8]) kit.box(body, [x, 1.6, 3.4], [x + 0.8, 9.4, 4.6]);
  kit.box(body, [1.2, 8.6, 3.4], [8.8, 9.6, 4.6]);
  for (let i = 0; i < 3; i++)
    kit.box(i % 2 ? WHITE : accent, [3.2 + i * 0.5, 1.6 + i, 2.8 + i * 0.3], [6.8 - i * 0.5, 2.5 + i, 5.2 - i * 0.3]);
  kit.animate(
    "slide",
    [0, 0, 0],
    (head) => {
      head.box(DARK, [3.2, 6.8, 3.2], [4.8, 8.6, 4.8], { bevel: 0.2 });
      head.cylinder(DARK, [4, 6.4, 4], 0.2, 0.8, { top: 0.6, sides: 12 });
      head.sphere(light, [4, 5.8, 4], 0.3, { surface: "glow" });
    },
    { period: 3, by: [2, 0, 0] },
  );
};

const laserCutter: Draw = (kit, { body, accent, light }) => {
  block(kit, body, 0.4, 0, 1.2, 9.6, 2.6, 6.8);
  top(kit, WHITE, 2.6, rect(1.4, 2.2, 8.6, 6));
  for (const [a, b] of [
    [
      [3, 3],
      [7, 3],
    ],
    [
      [7, 3],
      [7, 5.2],
    ],
    [
      [7, 5.2],
      [3, 5.2],
    ],
    [
      [3, 5.2],
      [3, 3],
    ],
  ] as const)
    top(kit, accent, 2.7, stroke(a, b, 0.35));
  for (const x of [0.6, 8.8]) kit.box(DARK, [x, 2.6, 3], [x + 0.6, 6, 3.8]);
  kit.box(DARK, [0.6, 5.6, 3], [9.4, 6.4, 3.8]);
  kit.animate(
    "slide",
    [0, 0, 0],
    (head) => {
      head.box(accent, [2.2, 4.8, 2.6], [3.8, 6.8, 4.8], { bevel: 0.25 });
      head.cylinder(light, [3, 3.8, 4.2], 0.14, 2, { surface: "glow", sides: 8 });
      head.sphere(light, [3, 2.8, 4.2], 0.42, { surface: "glow" });
    },
    { period: 2.6, by: [4, 0, 0] },
  );
};

const vpn: Draw = (kit, { body, light }) => {
  shadow(kit, 1.6, 3, 8.4, 5);
  kit.tube(
    DARK,
    [
      [3, 5, 4],
      [3, 7.6, 4],
      [5, 9.3, 4],
      [7, 7.6, 4],
      [7, 5, 4],
    ],
    0.65,
  );
  kit.slab(body, rounded(1.6, 0, 8.4, 6, 0.9), 3, 5);
  front(kit, WHITE, 5, circle(5, 3.6, 1.15));
  front(kit, WHITE, 5, [
    [4.55, 3.4],
    [5.45, 3.4],
    [5.9, 1.2],
    [4.1, 1.2],
  ]);
  blink(kit, 5, 7.4, 5, light, 0.32);
};

const proxy: Draw = (kit, { body, accent, light }) => {
  sign(kit, body, 1.4, 0, 8.6, 7.6);
  front(kit, WHITE, 4.8, arrow([2.4, 5.2], [7.6, 5.2], 0.8));
  front(kit, WHITE, 4.8, arrow([7.6, 2.4], [2.4, 2.4], 0.8));
  for (const [y, way, colour] of [
    [8, 1, accent],
    [8.9, -1, light],
  ] as const) {
    kit.animate(
      "slide",
      [0, 0, 0],
      (packet) => packet.box(colour, [way > 0 ? 1.4 : 7.6, y - 0.3, 3.5], [way > 0 ? 2.4 : 8.6, y + 0.5, 4.3]),
      { period: 2.4, by: [way * 6.2, 0, 0] },
    );
  }
};

const tunnel: Draw = (kit, { body, accent, light }) => {
  const arch = (r: number): [number, number][] =>
    Array.from({ length: 17 }, (_, i) => {
      const a = (i / 16) * Math.PI;
      return [4 - Math.cos(a) * r, Math.sin(a) * r * 1.5];
    });
  shadow(kit, 1, 0.4, 9, 7.6);
  kit.slab(body, arch(3.8), 1, 8.6, { axis: "x" });
  kit.slab(WHITE, arch(3), 8.55, 8.75, { axis: "x", edges: false });
  kit.slab(DARK, arch(2.3), 8.7, 8.9, { axis: "x", edges: false });
  for (const x of [3, 6]) kit.slab(accent, arch(3.95), x, x + 0.6, { axis: "x" });
  kit.animate("slide", [0, 0, 0], (packet) => packet.box(light, [8.6, 0.4, 3.4], [9.2, 1.4, 4.6]), {
    period: 1.8,
    by: [0.8, 0, 0],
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
