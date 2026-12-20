/** The newer objects as this style's appliances: soft casings on little feet, with slots, handles and screens. */
import type { Kit, Point } from "../../kit.ts";
import { designed, type Paint } from "../design.ts";
import {
  CASE,
  DARK,
  DEEP,
  dot,
  drum,
  FOOT,
  feet,
  front,
  handle,
  patch,
  right,
  screen,
  shadow,
  slots,
  soft,
  STONE,
  TAUPE,
  top,
  winking,
} from "./parts.ts";

type Draw = (kit: Kit, paint: Paint) => void;

/** An appliance: feet, a dark kick plate and a soft casing. */
const unit = (
  kit: Kit,
  colour: string,
  [x0, z0]: readonly [number, number],
  [x1, z1]: readonly [number, number],
  height: number,
) => {
  feet(kit, x0, z0, x1, z1);
  kit.box(DARK, [x0 + 0.1, FOOT, z0 + 0.1], [x1 - 0.1, FOOT + 0.45, z1 - 0.1]);
  kit.box(colour, [x0, FOOT + 0.45, z0], [x1, height, z1], { bevel: 0.45 });
};

const lamp = (kit: Kit, colour: string, at: number, u: number, v: number, radius = 0.22, period = 2) =>
  winking(kit, period, (lamps) => dot(lamps, colour, front(at), u, v, radius, 0.2, "glow"));

const nas: Draw = (kit, { body, accent, light }) => {
  unit(kit, body, [0.8, 1.2], [9.2, 6.4], 6.4);
  const face = front(6.4);
  for (let i = 0; i < 4; i++) {
    const u = 1.4 + i * 1.85;
    patch(kit, DEEP, face, u, 1.9, u + 1.65, 5.3, 0.08);
    patch(kit, STONE, face, u + 0.15, 2.05, u + 1.5, 5.15, 0.2);
    handle(kit, face, u + 0.45, 4.3, u + 1.2, 4.6);
    lamp(kit, light, 6.5, u + 0.82, 2.5, 0.2, 1.4 + i * 0.4);
  }
  patch(kit, accent, face, 1.4, 5.55, 8.6, 6, 0.1);
  slots(kit, right(9.2), 2.2, 2, 5.4, 5, 6);
};

const wifiHotspot: Draw = (kit, { body, accent, light }) => {
  unit(kit, body, [1.8, 2], [8.2, 6], 3.2);
  for (const x of [2.7, 7.3]) {
    drum(kit, DARK, x, 3, 0.45, 3.2, 3.8);
    drum(kit, CASE, x, 3, 0.26, 3.7, 8.6, 0.2);
  }
  for (const r of [1.5, 0.95, 0.4]) kit.torus(r === 0.4 ? accent : TAUPE, [5, 3.22, 4], r, 0.1);
  patch(kit, DEEP, front(6), 2.6, 1.5, 7.4, 2.5);
  for (let i = 0; i < 4; i++) lamp(kit, light, 6.1, 3.3 + i * 1.1, 2, 0.18, 1 + i * 0.5);
};

const modem: Draw = (kit, { body, accent, light }) => {
  unit(kit, body, [1.2, 1.8], [8.8, 6.2], 3.8);
  patch(kit, accent, top(3.8), 1.8, 2.4, 8.2, 3.2);
  slots(kit, top(3.8), 2, 3.6, 8, 5.8, 4);
  patch(kit, DEEP, front(6.2), 1.8, 1.7, 8.2, 2.9);
  for (let i = 0; i < 6; i++) lamp(kit, light, 6.35, 2.4 + i * 1.05, 2.3, 0.18, 0.8 + (i % 3) * 0.5);
  slots(kit, right(8.8), 2.6, 1.6, 5.4, 3, 3);
};

const camera: Draw = (kit, { body, accent, light }) => {
  unit(kit, STONE, [3, 2.2], [7, 5.8], 2);
  drum(kit, TAUPE, 5, 4, 0.6, 2, 4.6);
  kit.animate(
    "sweep",
    [5, 6, 4],
    (head) => {
      head.box(body, [2.8, 4.4, 2], [7.2, 8, 5.6], { bevel: 1.2 });
      dot(head, CASE, front(5.6), 5, 6.2, 1.55, 0.35);
      dot(head, DEEP, front(5.95), 5, 6.2, 1.1, 0.25);
      dot(head, accent, front(6.2), 5, 6.2, 0.6, 0.15);
      dot(head, "#ffffff", front(6.35), 4.65, 6.55, 0.18, 0.05, "glow");
      head.box(DARK, [2.6, 7.8, 2.4], [7.4, 8.3, 6.2], { bevel: 0.2 });
      lamp(head, light, 5.65, 6.6, 5, 0.22, 1.2);
    },
    { period: 5 },
  );
};

const tv: Draw = (kit, { body, accent, light }) => {
  shadow(kit, 1.5, 2.8, 8.5, 5.2);
  kit.box(STONE, [3, 0, 3], [7, 0.45, 5.2], { bevel: 0.2 });
  kit.box(TAUPE, [4.4, 0.4, 3.4], [5.6, 2.6, 4]);
  kit.box(body, [0.4, 2.2, 3.4], [9.6, 8.4, 4.6], { bevel: 0.35 });
  screen(kit, front(4.6), 0.9, 2.7, 9.1, 7.9, accent, light);
};

const tablet: Draw = (kit, { body, accent, light }) => {
  shadow(kit, 2.2, 3.2, 7.8, 6.2);
  kit.box(STONE, [2.8, 0, 3.6], [7.2, 0.7, 6], { bevel: 0.3 });
  kit.box(body, [2.2, 0.6, 4], [7.8, 9.4, 4.9], { bevel: 0.4 });
  screen(kit, front(4.9), 2.6, 1.6, 7.4, 8.8, accent, light, false);
  for (let row = 0; row < 4; row++)
    for (let col = 0; col < 3; col++)
      patch(
        kit,
        [CASE, STONE, light, DARK][(row + col * 2) % 4]!,
        front(5.1),
        3.05 + col * 1.4,
        2.2 + row * 1.5,
        4.05 + col * 1.4,
        3.2 + row * 1.5,
        0.16,
      );
  dot(kit, DARK, front(4.9), 5, 1.1, 0.25);
};

const lightbulb: Draw = (kit, { body, light }) => {
  unit(kit, body, [2.8, 2], [7.2, 6], 2.4);
  drum(kit, TAUPE, 5, 4, 1.3, 2.4, 3);
  for (const y of [3, 3.5, 4]) drum(kit, STONE, 5, 4, 1.15, y, y + 0.42, 0.15);
  kit.sphere(light, [5, 6.6, 4], 2.3, { surface: "glow", detail: 4 });
  kit.sphere("#ffffff", [4.2, 7.5, 5.8], 0.35, { surface: "glow" });
  dot(kit, DARK, front(6), 5, 1.6, 0.35);
};

const powerStrip: Draw = (kit, { body, accent, light }) => {
  shadow(kit, 0.3, 2.6, 9.7, 5.4);
  kit.box(body, [0.3, 0.2, 2.6], [9.7, 2.2, 5.4], { bevel: 0.6 });
  for (let i = 0; i < 4; i++) {
    const x = 1.7 + i * 2.05;
    drum(kit, CASE, x, 4, 0.82, 2.15, 2.4, 0.08);
    for (const dx of [-0.3, 0.3]) dot(kit, DEEP, top(2.4), x + dx, 4, 0.15, 0.04);
  }
  patch(kit, accent, front(5.4), 0.9, 0.7, 2.1, 1.7, 0.2);
  lamp(kit, light, 5.6, 1.5, 1.2, 0.2);
  kit.tube(
    DARK,
    [
      [9.7, 1, 4],
      [10, 0.6, 4.8],
      [9.2, 0.3, 6],
      [7.6, 0.3, 6.2],
    ],
    0.24,
  );
};

const speaker: Draw = (kit, { body, accent, light }) => {
  unit(kit, body, [2.2, 1.8], [7.8, 5.8], 9.4);
  const face = front(5.8);
  patch(kit, accent, face, 2.7, 1.5, 7.3, 8.9, 0.08);
  for (const [v, r] of [
    [3.5, 1.7],
    [7, 1.1],
  ] as const) {
    dot(kit, DARK, face, 5, v, r, 0.25);
    dot(kit, TAUPE, face, 5, v, r * 0.66, 0.32);
    kit.animate("throb", [5, v, 6.2], (cone) => dot(cone, DEEP, front(5.8), 5, v, r * 0.3, 0.45), { period: 0.8 });
  }
  slots(kit, right(7.8), 2.4, 2, 5.2, 4, 5);
  lamp(kit, light, 5.9, 5, 5.5, 0.18);
};

const accessPoint: Draw = (kit, { body, accent, light }) => {
  unit(kit, STONE, [3, 2.4], [7, 5.6], 2);
  drum(kit, TAUPE, 5, 4, 0.7, 2, 3.6);
  drum(kit, body, 5, 4, 3.7, 3.6, 5, 0.6);
  drum(kit, CASE, 5, 4, 2.2, 5, 5.45, 0.25);
  kit.torus(accent, [5, 5.45, 4], 1.4, 0.14);
  winking(kit, 1.6, (ring) => ring.torus(light, [5, 5.5, 4], 0.7, 0.16, { surface: "glow" }));
  for (let i = -2; i <= 2; i++)
    dot(kit, DARK, front(4 + Math.cos(i * 0.22) * 3.6), 5 + Math.sin(i * 0.22) * 3.6, 4.3, 0.14, 0.15);
};

const patchPanel: Draw = (kit, { body, accent, light }) => {
  unit(kit, body, [0.4, 2.4], [9.6, 5], 5.2);
  const face = front(5);
  for (let i = 0; i < 6; i++) {
    const u = 1 + i * 1.4;
    for (const v of [1.9, 3.3]) {
      patch(kit, STONE, face, u, v, u + 1.1, v + 1, 0.12);
      patch(kit, DEEP, face, u + 0.18, v + 0.15, u + 0.92, v + 0.75, 0.18);
    }
    lamp(kit, light, 5.1, u + 0.55, 4.7, 0.14, 0.9 + (i % 3) * 0.6);
  }
  for (const [a, b, colour] of [
    [1.55, 4.35, accent],
    [2.95, 7.15, DARK],
    [5.75, 8.55, light],
  ] as const) {
    kit.tube(
      colour,
      [
        [a, 2.3, 5.2],
        [a, 1.6, 6.2],
        [(a + b) / 2, 0.8, 6.8],
        [b, 1.6, 6.2],
        [b, 2.3, 5.2],
      ],
      0.18,
    );
  }
};

const ups: Draw = (kit, { body, accent, light }) => {
  unit(kit, body, [2, 1.6], [8, 6], 8.4);
  const face = front(6);
  screen(kit, face, 2.8, 5.4, 7.2, 7.4, accent, light, false);
  for (let i = 0; i < 4; i++)
    winking(kit, i === 3 ? 1.2 : 100, (bar) =>
      patch(bar, light, front(6), 3.2 + i * 0.95, 5.8, 3.9 + i * 0.95, 7, 0.26, "glow"),
    );
  dot(kit, STONE, face, 5, 4, 0.7, 0.3);
  dot(kit, accent, face, 5, 4, 0.4, 0.4);
  slots(kit, face, 2.8, 1.5, 7.2, 3, 4);
  slots(kit, right(8), 2.4, 2, 5.2, 4.6, 5);
  handle(kit, top(8.4), 3.4, 3.4, 6.6, 3.9);
};

const printer: Draw = (kit, { body, accent, light }) => {
  unit(kit, body, [1, 1.6], [9, 6], 4.6);
  kit.box(STONE, [1.6, 4.5, 2.2], [8.4, 5.2, 5], { bevel: 0.3 });
  kit.box(CASE, [2.8, 5, 2], [7.2, 8.8, 2.5], { bevel: 0.1 });
  for (let i = 0; i < 3; i++)
    patch(kit, i ? TAUPE : accent, front(2.5), 3.4, 7.9 - i * 0.6, 6.6 - (i % 2), 8.15 - i * 0.6, 0.05);
  patch(kit, DEEP, front(6), 2.4, 2, 7.6, 2.8);
  kit.animate("slide", [0, 0, 0], (sheet) => sheet.box("#ffffff", [2.8, 2.2, 5.8], [7.2, 2.36, 7.2], { bevel: 0.05 }), {
    period: 2.4,
    by: [0, -0.4, 0.7],
  });
  screen(kit, front(6), 6, 3.3, 8.2, 4.2, accent, light, false);
  for (const u of [2, 2.8]) dot(kit, DARK, front(6), u, 3.8, 0.25);
};

const cellTower: Draw = (kit, { body, accent, light }) => {
  unit(kit, body, [2.8, 2.2], [7.2, 5.8], 3);
  slots(kit, front(5.8), 3.4, 1.3, 6.6, 2.6, 4);
  drum(kit, TAUPE, 5, 4, 0.45, 3, 8.8, 0.15);
  for (const y of [5.4, 7.4]) drum(kit, STONE, 5, 4, 0.9, y, y + 0.3, 0.1);
  for (const [dx, dz] of [
    [-1.2, 0],
    [1.2, 0],
    [0, 1.2],
    [0, -1.2],
  ] as const) {
    kit.box(CASE, [4.6 + dx, 7.4, 3.6 + dz], [5.4 + dx, 9.6, 4.4 + dz], { bevel: 0.25 });
    kit.box(accent, [4.75 + dx, 9, 3.75 + dz], [5.25 + dx, 9.7, 4.25 + dz]);
  }
  winking(kit, 1.2, (tip) => tip.sphere(light, [5, 9.9, 4], 0.35, { surface: "glow" }));
  kit.animate(
    "throb",
    [5, 8.5, 4],
    (rings) => {
      for (const r of [2.3, 3.1]) rings.torus(accent, [5, 8.5, 4], r, 0.11);
    },
    { period: 1.6 },
  );
};

const satelliteDish: Draw = (kit, { body, accent, light }) => {
  unit(kit, STONE, [2.4, 2], [7.6, 6], 2.2);
  drum(kit, TAUPE, 5, 4, 0.6, 2.2, 4.4);
  kit.animate(
    "sweep",
    [5, 6.4, 4],
    (dish) => {
      dish.cylinder(body, [5, 6.6, 4], 1.3, 1.5, { axis: "z", top: 3.3, sides: 40 });
      dish.torus(CASE, [5, 6.6, 4.75], 3.3, 0.2, { axis: "z" });
      dish.cylinder(STONE, [5, 6.6, 4.75], 2.8, 0.1, { axis: "z", sides: 40 });
      dish.tube(
        DARK,
        [
          [5, 6.6, 4.7],
          [5, 6.6, 6.7],
        ],
        0.12,
      );
      dot(dish, accent, front(6.6), 5, 6.6, 0.55, 0.45);
      lamp(dish, light, 7.1, 5, 6.6, 0.2, 1.4);
    },
    { period: 7 },
  );
};

const deskPhone: Draw = (kit, { body, accent, light }) => {
  feet(kit, 1.2, 1.8, 8.8, 6.4);
  kit.box(body, [1.2, FOOT, 1.8], [8.8, 3.2, 6.4], { bevel: 0.6 });
  screen(kit, top(3.2), 4.4, 2.3, 8.2, 3.7, accent, light, false);
  for (let row = 0; row < 3; row++)
    for (let col = 0; col < 4; col++)
      patch(
        kit,
        col === 3 ? accent : CASE,
        top(3.2),
        4.4 + col * 1,
        4.1 + row * 0.72,
        5.2 + col * 1,
        4.6 + row * 0.72,
        0.18,
      );
  kit.box(DARK, [1.8, 3.6, 2.2], [3.4, 4.5, 6], { bevel: 0.4 });
  for (const z of [2.7, 5.5]) drum(kit, DARK, 2.6, z, 0.85, 3.2, 3.9, 0.2);
  kit.tube(
    TAUPE,
    [
      [1.8, 3.8, 5.8],
      [0.7, 3, 6.6],
      [1.4, 1.4, 6.9],
      [2.8, 1.6, 6.4],
    ],
    0.14,
  );
  lamp(kit, light, 6.45, 7.8, 2.2, 0.2, 1);
};

const iotHub: Draw = (kit, { body, accent, light }) => {
  shadow(kit, 2, 1.4, 8, 6.6, 2.4);
  drum(kit, TAUPE, 5, 4, 2.6, 0, 0.7);
  drum(kit, body, 5, 4, 2.9, 0.6, 3.6, 1);
  drum(kit, CASE, 5, 4, 1.6, 3.6, 3.95, 0.2);
  winking(kit, 1.8, (ring) => ring.torus(light, [5, 3.95, 4], 1.05, 0.18, { surface: "glow" }));
  dot(kit, accent, front(6.85), 5, 2, 0.5, 0.25);
  kit.animate(
    "spin",
    [5, 5.6, 4],
    (devices) => {
      for (let i = 0; i < 3; i++) {
        const [x, z] = [5 + Math.cos(i * 2.094) * 3.5, 4 + Math.sin(i * 2.094) * 3.5];
        devices.box([CASE, accent, STONE][i]!, [x - 0.6, 5, z - 0.6], [x + 0.6, 6.2, z + 0.6], { bevel: 0.35 });
      }
    },
    { period: 7 },
  );
};

const gamesConsole: Draw = (kit, { body, accent, light }) => {
  unit(kit, body, [1.6, 1.2], [8.4, 4.4], 3);
  patch(kit, DEEP, front(4.4), 2.4, 1.6, 7.6, 2.2);
  lamp(kit, light, 4.55, 7.7, 1.9, 0.18);
  drum(kit, STONE, 6.4, 2.8, 1, 2.9, 3.2, 0.1);
  soft(
    kit,
    accent,
    [
      [1.8, 0.4],
      [3.2, 0],
      [4, 0.9],
      [6, 0.9],
      [6.8, 0],
      [8.2, 0.4],
      [7.8, 2.4],
      [6.6, 2.8],
      [3.4, 2.8],
      [2.2, 2.4],
    ],
    5.4,
    6.6,
  );
  patch(kit, CASE, front(6.6), 2.7, 1.65, 3.9, 2, 0.1);
  patch(kit, CASE, front(6.6), 3.12, 1.25, 3.48, 2.4, 0.1);
  for (const [u, v, c] of [
    [6.5, 1.5, light],
    [7.1, 2, CASE],
    [5.9, 2, STONE],
  ] as const)
    dot(kit, c, front(6.6), u, v, 0.27);
};

const printer3d: Draw = (kit, { body, accent, light }) => {
  unit(kit, body, [1.2, 1.6], [8.8, 6.6], 2.6);
  screen(kit, front(6.6), 2, 1.1, 4.6, 2.2, accent, light, false);
  dot(kit, DARK, front(6.6), 7.6, 1.6, 0.5, 0.35);
  for (const x of [1.6, 7.8]) kit.box(STONE, [x, 2.5, 3.6], [x + 0.6, 8.8, 4.4], { bevel: 0.2 });
  kit.box(accent, [1.4, 8.6, 3.4], [8.6, 9.5, 4.6], { bevel: 0.3 });
  for (let i = 0; i < 4; i++)
    drum(kit, i % 2 ? accent : light, 5, 4, 1.7 - i * 0.3, 2.6 + i * 0.6, 3.2 + i * 0.6, 0.15);
  kit.animate(
    "slide",
    [0, 0, 0],
    (head) => {
      head.box(CASE, [3, 6.6, 3.4], [4.8, 8, 4.9], { bevel: 0.3 });
      drum(head, TAUPE, 3.9, 4.1, 0.35, 5.9, 6.6, 0.1);
    },
    { period: 3, by: [2.2, 0, 0] },
  );
};

const laserCutter: Draw = (kit, { body, accent, light }) => {
  unit(kit, body, [0.6, 1.2], [9.4, 6.6], 3.4);
  patch(kit, DEEP, top(3.4), 1.4, 2.4, 8.6, 6, 0.06);
  patch(kit, "#d9b988", top(3.4), 2.4, 3, 7.6, 5.4, 0.14);
  kit.box(STONE, [0.6, 3.3, 1.2], [9.4, 5.8, 2.2], { bevel: 0.35 });
  for (const x of [0.9, 8.6]) kit.box(TAUPE, [x, 3.4, 3.4], [x + 0.5, 4.8, 4.6]);
  kit.box(DARK, [0.9, 4.6, 3.8], [9.1, 5, 4.2]);
  kit.animate(
    "slide",
    [0, 0, 0],
    (head) => {
      head.box(accent, [2.2, 4.2, 3.5], [3.6, 5.6, 4.9], { bevel: 0.3 });
      head.cylinder(light, [2.9, 3.9, 4.2], 0.09, 0.8, { surface: "glow", sides: 6 });
      head.sphere(light, [2.9, 3.6, 4.2], 0.3, { surface: "glow" });
    },
    { period: 2.6, by: [4.2, 0, 0] },
  );
  screen(kit, front(6.6), 1.4, 1.3, 3.8, 2.8, accent, light, false);
  slots(kit, front(6.6), 5, 1.3, 8.4, 2.8, 4);
};

const vpn: Draw = (kit, { body, accent, light }) => {
  unit(kit, body, [2, 2.2], [8, 5.6], 6);
  kit.tube(
    STONE,
    [
      [3.4, 5.9, 3.9],
      [3.4, 8, 3.9],
      [5, 9.3, 3.9],
      [6.6, 8, 3.9],
      [6.6, 5.9, 3.9],
    ],
    0.55,
  );
  dot(kit, accent, front(5.6), 5, 3.8, 1.5, 0.2);
  dot(kit, DEEP, front(5.8), 5, 4.1, 0.5, 0.1);
  patch(kit, DEEP, front(5.8), 4.75, 2.9, 5.25, 4, 0.1);
  lamp(kit, light, 5.7, 7.1, 5.2, 0.24);
};

const proxy: Draw = (kit, { body, accent, light }) => {
  unit(kit, body, [2.8, 1.8], [7.2, 5.4], 5.4);
  screen(kit, front(5.4), 3.4, 2.4, 6.6, 4.4, accent, light);
  for (const [y, z, way, colour] of [
    [6.3, 3, 1, accent],
    [8, 4.4, -1, light],
  ] as const) {
    kit.box(STONE, [0.6, y - 0.4, z - 0.55], [9.4, y, z + 0.55], { bevel: 0.15 });
    kit.animate(
      "slide",
      [0, 0, 0],
      (parcel) =>
        parcel.box(colour, [way > 0 ? 0.8 : 8, y, z - 0.45], [way > 0 ? 2 : 9.2, y + 1, z + 0.45], { bevel: 0.2 }),
      { period: 2.6, by: [way * 7.2, 0, 0] },
    );
  }
  drum(kit, TAUPE, 5, 3.6, 0.3, 5.4, 7.6, 0.1);
};

const tunnel: Draw = (kit, { body, accent, light }) => {
  feet(kit, 0.8, 2, 9.2, 6);
  for (const x of [1.4, 7.8]) kit.box(STONE, [x, FOOT, 2.4], [x + 0.8, 2.2, 5.6], { bevel: 0.2 });
  kit.cylinder(body, [5, 4.2, 4], 2.2, 8.4, { axis: "x", sides: 36 });
  for (const x of [1, 3.6, 6.4, 9]) kit.cylinder(CASE, [x, 4.2, 4], 2.6, 0.7, { axis: "x", sides: 36 });
  kit.cylinder(DEEP, [9.45, 4.2, 4], 1.9, 0.12, { axis: "x", sides: 36 });
  kit.cylinder(accent, [9.55, 4.2, 4], 0.8, 0.08, { axis: "x", sides: 36 });
  kit.animate(
    "slide",
    [0, 0, 0],
    (pulse) => pulse.torus(light, [1.8, 4.2, 4], 2.3, 0.14, { axis: "x", surface: "glow" }),
    { period: 1.6, by: [6.4, 0, 0] },
  );
  patch(kit, DEEP, front(6.2), 3.9, 3.6, 6.1, 4.8);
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
