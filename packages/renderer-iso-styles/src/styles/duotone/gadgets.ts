/** The newer objects as pieces of this style's plant: tanks, masts, conveyors and pipework. */
import type { Kit, Point } from "../../kit.ts";
import { designed, type Paint } from "../design.ts";
import { beacon, belt, crate, ladder, plinth, rail, rod, stripes, truss } from "./parts.ts";

/** `body` is the world's colour, `accent` the mark it is drawn with, `light` its lamps. */
type Draw = (kit: Kit, paint: Paint) => void;

const lamp = (kit: Kit, dark: string, light: string, at: Point, radius = 0.35, period = 1.5) =>
  kit.animate("blink", [0, 0, 0], (on) => beacon(on, dark, light, at, radius), { period });

/** A valve wheel lying flat, turning. */
const valve = (kit: Kit, dark: string, [x, y, z]: Point, radius: number, period = 4) =>
  kit.animate(
    "spin",
    [x, y, z],
    (wheel) => {
      wheel.cylinder(dark, [x, y - 0.2, z], 0.3, 0.4);
      wheel.torus(dark, [x, y, z], radius, 0.13);
      wheel.box(dark, [x - radius, y - 0.08, z - 0.08], [x + radius, y + 0.08, z + 0.08]);
      wheel.box(dark, [x - 0.08, y - 0.08, z - radius], [x + 0.08, y + 0.08, z + radius]);
    },
    { period },
  );

/** A wheel standing on a front face, turning. */
const flywheel = (kit: Kit, dark: string, colour: string, [x, y, z]: Point, radius: number, period = 2) =>
  kit.animate(
    "roll",
    [x, y, z],
    (wheel) => {
      wheel.torus(dark, [x, y, z], radius, 0.2, { axis: "z" });
      for (const [dx, dy] of [
        [1, 0],
        [0, 1],
      ] as const)
        rod(wheel, dark, [x - dx * radius, y - dy * radius, z], [x + dx * radius, y + dy * radius, z], 0.12);
      wheel.cylinder(colour, [x, y, z], radius * 0.3, 0.4, { axis: "z", sides: 8 });
    },
    { period },
  );

/** Racks of drums stacked behind a gantry. */
const nas: Draw = (kit, { body, accent, light }) => {
  plinth(kit, accent, 0.2, 0.6, 9.8, 7.4);
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 4; i++) {
      const [x, y] = [1.6 + i * 2.25, 1.6 + row * 2];
      kit.cylinder(body, [x, y, 3.8], 0.85, 4.4, { axis: "z", sides: 16 });
      kit.torus(accent, [x, y, 6.05], 0.62, 0.1, { axis: "z" });
      if (row === 1) lamp(kit, accent, light, [x, y - 0.3, 6.3], 0.2, 1 + i * 0.3);
    }
    kit.box(accent, [0.4, 0.55 + row * 2, 2], [9.6, 0.75 + row * 2, 5.8]);
  }
  truss(kit, accent, 0.5, 2, 9.5, 5.8, 0.6, 7.4, 1, 0.16);
  rail(
    kit,
    accent,
    [
      [0.5, 5.8],
      [5, 5.8],
      [9.5, 5.8],
      [9.5, 2],
    ],
    7.4,
    0.9,
  );
};

/** A radio shed with a lattice aerial. */
const wifiHotspot: Draw = (kit, { body, accent, light }) => {
  plinth(kit, accent, 1, 1, 9, 7);
  kit.box(body, [1.6, 0.6, 1.8], [8.4, 3, 6.2]);
  stripes(kit, accent, 1.6, 0.7, 8.4, 1.5, 6.2);
  truss(kit, accent, 3.8, 2.8, 6.2, 5.2, 3, 7.4, 2, 0.14);
  rod(kit, accent, [5, 7.4, 4], [5, 9.2, 4], 0.14);
  kit.animate(
    "throb",
    [5, 8.6, 4],
    (rings) => {
      for (const r of [1.4, 2.2]) rings.torus(body, [5, 8.6, 4], r, 0.14);
    },
    { period: 1.6 },
  );
  lamp(kit, accent, light, [5, 9.1, 4], 0.45, 1.2);
};

/** A dispatch belt feeding the wire. */
const modem: Draw = (kit, { body, accent, light }) => {
  plinth(kit, accent, 0.2, 0.8, 9.8, 7.2, 0.4);
  kit.box(body, [0.8, 0.4, 1.4], [5, 4.6, 4.4]);
  kit.box(accent, [0.6, 4.6, 1.2], [5.2, 5, 4.6]);
  for (let i = 0; i < 3; i++) lamp(kit, accent, light, [1.6 + i * 1.3, 5, 3], 0.3, 0.8 + i * 0.4);
  belt(kit, accent, body, 0.4, 9.6, 4.8, 7, 1.8);
  kit.animate("slide", [0, 0, 0], (load) => crate(load, accent, light, [1, 2, 5.3], 1.3, 0.9, 1.2), {
    period: 3,
    by: [6.4, 0, 0],
  });
  rod(kit, accent, [8.4, 0.4, 2.4], [8.4, 7.6, 2.4], 0.24);
  kit.box(accent, [7.2, 7, 2.25], [9.6, 7.3, 2.55]);
  rod(kit, accent, [5, 4.4, 2.4], [8.4, 7.2, 2.4], 0.08);
};

/** A searchlight tower that turns to watch the yard. */
const camera: Draw = (kit, { body, accent, light }) => {
  plinth(kit, accent, 1.2, 0.8, 8.8, 7.2);
  truss(kit, body, 3.2, 2.2, 6.8, 5.8, 0.6, 5, 2, 0.22);
  kit.box(accent, [2.4, 5, 1.6], [7.6, 5.4, 6.4]);
  rail(
    kit,
    accent,
    [
      [2.5, 6.3],
      [7.5, 6.3],
      [7.5, 1.7],
    ],
    5.4,
    0.9,
  );
  kit.animate(
    "sweep",
    [5, 7, 4],
    (head) => {
      head.cylinder(accent, [5, 5.9, 4], 0.5, 1, { sides: 10 });
      head.cylinder(body, [5, 7.2, 4.2], 1.3, 3, { axis: "z", sides: 20 });
      head.cylinder(accent, [5, 7.2, 5.8], 1.5, 0.4, { axis: "z", sides: 20 });
      head.cylinder(light, [5, 7.2, 6.05], 1, 0.15, { axis: "z", sides: 20, surface: "glow" });
    },
    { period: 5 },
  );
  ladder(kit, accent, 4.4, 6.5, 0.6, 5);
};

/** A great signboard on steel legs. */
const tv: Draw = (kit, { body, accent, light }) => {
  plinth(kit, accent, 0.4, 2.4, 9.6, 5.6, 0.4);
  truss(kit, accent, 1.6, 3, 8.4, 4.4, 0.4, 3, 1, 0.16);
  kit.box(accent, [0.3, 3, 3.4], [9.7, 8.6, 4.4]);
  kit.box(body, [0.8, 3.5, 4.35], [9.2, 8.1, 4.55]);
  for (let i = 0; i < 4; i++) kit.box(accent, [1.5 + i * 1.2, 4, 4.5], [2.3 + i * 1.2, 5 + i * 0.7, 4.65]);
  kit.animate("slide", [0, 0, 0], (bar) => bar.box(light, [6.4, 7.4, 4.55], [8.6, 7.7, 4.68], { surface: "glow" }), {
    period: 2,
    by: [0, -3.2, 0],
  });
  rail(
    kit,
    accent,
    [
      [0.4, 5.4],
      [5, 5.4],
      [9.6, 5.4],
    ],
    3,
    0.8,
  );
};

/** A control pillar with gauges, leaning on its stand. */
const tablet: Draw = (kit, { body, accent, light }) => {
  plinth(kit, accent, 1.6, 3.1, 8.4, 6.4, 0.5);
  kit.box(accent, [2.4, 0.5, 3.6], [7.6, 9.2, 5]);
  kit.box(body, [2.8, 1.6, 4.95], [7.2, 8.6, 5.15]);
  for (let row = 0; row < 3; row++) {
    for (const x of [3.9, 6.1]) {
      const y = 2.7 + row * 2.2;
      kit.cylinder(accent, [x, y, 5.2], 0.85, 0.15, { axis: "z", sides: 16 });
      kit.cylinder(light, [x, y, 5.3], 0.6, 0.1, { axis: "z", sides: 16, surface: "glow" });
      kit.animate(
        "sweep",
        [x, y, 5.45],
        (needle) => rod(needle, accent, [x, y, 5.45], [x + 0.5, y + 0.3, 5.45], 0.09),
        { period: 2 + row + x * 0.1 },
      );
    }
  }
  stripes(kit, body, 2.4, 0.6, 7.6, 1.4, 5, 0.5);
};

/** A lamp mast over the works, its great globe burning. */
const lightbulb: Draw = (kit, { body, accent, light }) => {
  plinth(kit, accent, 2, 1.4, 8, 6.6);
  truss(kit, body, 3.9, 2.9, 6.1, 5.1, 0.6, 4.6, 2, 0.17);
  kit.cylinder(accent, [5, 4.9, 4], 1.5, 0.6, { sides: 16 });
  kit.sphere(light, [5, 7, 4], 1.8, { surface: "glow", detail: 4 });
  for (const axis of ["x", "z"] as const) kit.torus(accent, [5, 7, 4], 1.9, 0.1, { axis });
  kit.cylinder(accent, [5, 9, 4], 1.2, 0.7, { sides: 16, top: 0.2 });
  ladder(kit, accent, 4.4, 5.2, 0.6, 4.6);
};

/** A manifold: one feed, four outlets with their valves. */
const powerStrip: Draw = (kit, { body, accent, light }) => {
  plinth(kit, accent, 0, 2.3, 10, 5.8, 0.4);
  kit.cylinder(body, [5, 1.9, 4], 1, 9.2, { axis: "x", sides: 20 });
  for (const x of [0.5, 9.5]) kit.cylinder(accent, [x, 1.9, 4], 1.2, 0.4, { axis: "x", sides: 20 });
  for (let i = 0; i < 4; i++) {
    const x = 1.8 + i * 2.1;
    rod(kit, accent, [x, 2.4, 4], [x, 4, 4], 0.35);
    valve(kit, accent, [x, 4.2, 4], 0.75, 2 + i);
    kit.cylinder(accent, [x, 1.7, 5.05], 0.45, 0.3, { axis: "z", sides: 12 });
  }
  lamp(kit, accent, light, [9.3, 3.1, 4], 0.35, 1.2);
};

/** A siren on its stand, sounding. */
const speaker: Draw = (kit, { body, accent, light }) => {
  plinth(kit, accent, 1, 0.6, 9, 7.4);
  truss(kit, accent, 3.4, 2.4, 6.6, 5.6, 0.6, 3.6, 1, 0.2);
  kit.box(body, [2.6, 3.6, 1.8], [7.4, 5.2, 5]);
  kit.cylinder(body, [5, 6.4, 4.6], 0.8, 3.4, { axis: "z", top: 2.6, sides: 20 });
  kit.torus(accent, [5, 6.4, 6.3], 2.6, 0.22, { axis: "z" });
  kit.cylinder(accent, [5, 6.4, 5.9], 0.7, 0.8, { axis: "z", sides: 12 });
  kit.animate(
    "throb",
    [5, 6.4, 6.6],
    (waves) => {
      for (const r of [3.1, 3.8]) {
        for (const side of [-1, 1])
          waves.tube(
            accent,
            [
              [5 + side * r * 0.75, 5, 6.6],
              [5 + side * r, 6.4, 6.6],
              [5 + side * r * 0.75, 7.8, 6.6],
            ],
            0.13,
          );
      }
    },
    { period: 0.9 },
  );
  lamp(kit, accent, light, [3, 5.2, 2.4], 0.35, 1);
};

/** A spherical relay tank, rings round it. */
const accessPoint: Draw = (kit, { body, accent, light }) => {
  plinth(kit, accent, 1.4, 0.8, 8.6, 7.2);
  truss(kit, accent, 3, 2, 7, 6, 0.6, 3.4, 1, 0.2);
  kit.sphere(body, [5, 5, 4], 2.3, { detail: 6 });
  kit.torus(accent, [5, 5, 4], 2.32, 0.14);
  kit.animate(
    "throb",
    [5, 5, 4],
    (rings) => {
      for (const r of [3, 3.7]) rings.torus(body, [5, 5, 4], r, 0.11);
    },
    { period: 1.8 },
  );
  lamp(kit, accent, light, [5, 7.2, 4], 0.4, 1.3);
  ladder(kit, accent, 4.4, 6.4, 0.6, 3.6);
};

/** A wall of pipe unions with hoses looped between them. */
const patchPanel: Draw = (kit, { body, accent, light }) => {
  plinth(kit, accent, 0, 1.2, 10, 6.8);
  kit.box(body, [0.4, 0.6, 2.6], [9.6, 6, 4]);
  kit.box(accent, [0.3, 6, 2.5], [9.7, 6.4, 4.1]);
  for (let i = 0; i < 5; i++) {
    const x = 1.4 + i * 1.8;
    for (const y of [2.2, 4.4]) {
      kit.cylinder(accent, [x, y, 4.2], 0.55, 0.5, { axis: "z", sides: 8 });
      kit.cylinder(body, [x, y, 4.5], 0.25, 0.2, { axis: "z", sides: 8 });
    }
    lamp(kit, accent, light, [x, 6.4, 3.3], 0.22, 0.9 + (i % 3) * 0.5);
  }
  for (const [a, b, y] of [
    [1.4, 5, 2.2],
    [3.2, 8.6, 4.4],
    [6.8, 8.6, 2.2],
  ] as const) {
    kit.tube(
      accent,
      [
        [a, y, 4.5],
        [a, y - 0.4, 6],
        [(a + b) / 2, y - 1.1, 6.4],
        [b, y - 0.4, 6],
        [b, y, 4.5],
      ],
      0.2,
    );
  }
};

/** Accumulator tanks with a flywheel keeping them charged. */
const ups: Draw = (kit, { body, accent, light }) => {
  plinth(kit, accent, 0.4, 0.8, 9.6, 7.2);
  for (const x of [2.4, 6]) {
    kit.cylinder(body, [x, 3.6, 3], 1.6, 6, { sides: 24 });
    for (const y of [1.6, 3.6, 5.6]) kit.torus(accent, [x, y, 3], 1.62, 0.1);
    kit.sphere(body, [x, 6.6, 3], 1.6, { scale: [1, 0.55, 1], detail: 5 });
    lamp(kit, accent, light, [x, 7.4, 3], 0.35, 1 + x * 0.2);
  }
  rod(kit, accent, [2.4, 7.4, 3], [6, 7.4, 3], 0.2);
  kit.box(accent, [6.6, 0.6, 4.6], [9.2, 3.4, 5.8]);
  flywheel(kit, accent, body, [7.9, 3.2, 6.2], 1.7, 1.6);
  stripes(kit, body, 0.6, 0.7, 5.8, 1.7, 5.2, 0.55);
};

/** A rotary press, sheets feeding off the rollers. */
const printer: Draw = (kit, { body, accent, light }) => {
  plinth(kit, accent, 0.4, 0.6, 9.6, 7.4);
  for (const x of [1, 6.8]) kit.box(body, [x, 0.6, 1.4], [x + 1, 6, 4.4]);
  for (const [y, z] of [
    [5, 2.2],
    [3.2, 3.6],
  ] as const) {
    kit.cylinder(accent, [4.4, y, z], 1.05, 5, { axis: "x", sides: 20 });
    kit.cylinder(body, [4.4, y, z], 1.1, 3.6, { axis: "x", sides: 20 });
  }
  flywheel(kit, accent, body, [7.3, 4.4, 4.8], 1.5, 2);
  belt(kit, accent, body, 2, 6.4, 4.6, 7, 1.8);
  kit.animate("slide", [0, 0, 0], (sheet) => sheet.box(light, [2.3, 1.95, 4.4], [4.4, 2.05, 6]), {
    period: 1.8,
    by: [1.8, 0, 0.6],
  });
  for (let i = 0; i < 4; i++) kit.box(light, [7.2, 0.65 + i * 0.3, 5.2], [9.2, 0.88 + i * 0.3, 6.9]);
};

/** A transmitter pylon carrying drums of aerials. */
const cellTower: Draw = (kit, { body, accent, light }) => {
  plinth(kit, accent, 2, 1.2, 8, 6.8, 0.5);
  truss(kit, accent, 3.4, 2.4, 6.6, 5.6, 0.5, 8, 3, 0.18);
  kit.box(accent, [2.8, 8, 1.8], [7.2, 8.3, 6.2]);
  for (const [x, z] of [
    [2.9, 4],
    [7.1, 4],
    [5, 6.1],
  ] as const)
    kit.box(body, [x - 0.35, 7.3, z - 0.35], [x + 0.35, 9.3, z + 0.35]);
  rod(kit, accent, [5, 8.3, 4], [5, 10, 4], 0.14);
  lamp(kit, accent, light, [5, 9.7, 4], 0.4, 1);
  kit.animate(
    "throb",
    [5, 8.6, 4],
    (rings) => {
      for (const r of [3.2, 4]) rings.torus(body, [5, 8.6, 4], r, 0.11);
    },
    { period: 1.7 },
  );
  ladder(kit, body, 4.4, 5.8, 0.5, 8);
};

/** A tracking dish on a turning mount. */
const satelliteDish: Draw = (kit, { body, accent, light }) => {
  plinth(kit, accent, 1.2, 0.8, 8.8, 7.2);
  truss(kit, body, 3, 2, 7, 6, 0.6, 3, 1, 0.22);
  kit.box(accent, [2.6, 3, 1.6], [7.4, 3.5, 6.4]);
  kit.animate(
    "sweep",
    [5, 5, 4],
    (head) => {
      head.cylinder(accent, [5, 4.2, 4], 0.7, 1.4, { sides: 10 });
      head.cylinder(body, [5, 6.6, 4.4], 1, 1.6, { axis: "z", top: 3.3, sides: 24 });
      head.torus(accent, [5, 6.6, 5.2], 3.3, 0.2, { axis: "z" });
      head.cylinder(accent, [5, 6.6, 5], 1.3, 0.2, { axis: "z", sides: 24 });
      for (const a of [0.5, 2.6, 4.7])
        rod(head, accent, [5 + Math.cos(a) * 3, 6.6 + Math.sin(a) * 3, 5.2], [5, 6.6, 7.2], 0.08);
      head.sphere(light, [5, 6.6, 7.2], 0.45, { surface: "glow" });
    },
    { period: 7 },
  );
  rail(
    kit,
    accent,
    [
      [2.7, 6.3],
      [7.3, 6.3],
      [7.3, 1.7],
    ],
    3.5,
    0.8,
  );
};

/** The works telephone on its post, bell going. */
const deskPhone: Draw = (kit, { body, accent, light }) => {
  plinth(kit, accent, 1.8, 1.2, 8.2, 6.8);
  kit.box(accent, [4.4, 0.6, 2.6], [5.6, 2.8, 3.8]);
  kit.box(body, [2.8, 2.8, 2.4], [7.2, 8, 4.6]);
  stripes(kit, accent, 2.8, 2.9, 7.2, 3.7, 4.6, 0.45);
  for (let row = 0; row < 3; row++)
    for (let col = 0; col < 3; col++)
      kit.box(accent, [3.6 + col * 1.05, 4.2 + row * 0.85, 4.55], [4.3 + col * 1.05, 4.8 + row * 0.85, 4.8]);
  kit.tube(
    accent,
    [
      [2.4, 7.4, 4.8],
      [2, 6.4, 5.2],
      [2, 4.8, 5.2],
      [2.4, 3.8, 4.8],
    ],
    0.42,
  );
  kit.tube(
    accent,
    [
      [2.4, 3.8, 4.8],
      [3.4, 2.6, 5.4],
      [5, 3, 4.8],
    ],
    0.08,
  );
  kit.animate(
    "sweep",
    [5, 8.8, 3.5],
    (bell) => {
      for (const x of [4.1, 5.9]) bell.sphere(accent, [x, 8.6, 3.5], 0.75, { scale: [1, 0.8, 1] });
    },
    { period: 0.5 },
  );
  lamp(kit, accent, light, [5, 8, 3.5], 0.35, 0.8);
};

/** A pump station with pipes out to every corner. */
const iotHub: Draw = (kit, { body, accent, light }) => {
  plinth(kit, accent, 0.6, 0.6, 9.4, 7.4, 0.4);
  kit.cylinder(body, [5, 2.2, 4], 2, 3.6, { sides: 8 });
  kit.cylinder(accent, [5, 4.2, 4], 2.3, 0.4, { sides: 8 });
  valve(kit, accent, [5, 5.2, 4], 1.5, 3);
  for (const [x, z] of [
    [1.6, 1.6],
    [8.4, 1.6],
    [1.6, 6.4],
    [8.4, 6.4],
  ] as const) {
    kit.cylinder(body, [x, 1.2, z], 0.8, 1.6, { sides: 12 });
    kit.tube(
      accent,
      [
        [5, 3, 4],
        [x, 3, z],
        [x, 2, z],
      ],
      0.22,
    );
    lamp(kit, accent, light, [x, 2, z], 0.3, 1 + (x + z) * 0.08);
  }
};

/** A test rig with a great wheel to play with. */
const gamesConsole: Draw = (kit, { body, accent, light }) => {
  plinth(kit, accent, 0.6, 0.6, 9.4, 7.4);
  kit.box(body, [1.2, 0.6, 1.6], [8.8, 3.4, 5.4]);
  kit.box(accent, [1, 3.4, 1.4], [9, 3.8, 5.6]);
  flywheel(kit, accent, body, [3.2, 5.6, 3.6], 1.7, 3);
  rod(kit, accent, [6.8, 3.8, 3.5], [7.6, 6.2, 3.5], 0.22);
  kit.sphere(light, [7.6, 6.3, 3.5], 0.65, { surface: "glow" });
  for (let i = 0; i < 3; i++) lamp(kit, accent, light, [4.8 + i * 1.3, 3.8, 4.8], 0.35, 0.6 + i * 0.3);
  stripes(kit, accent, 1.2, 0.8, 8.8, 2, 5.4, 0.55);
};

/** A casting gantry building its piece course by course. */
const printer3d: Draw = (kit, { body, accent, light }) => {
  plinth(kit, accent, 0.4, 0.8, 9.6, 7.2);
  for (const x of [1, 8.6]) truss(kit, accent, x, 3.2, x + 0.6, 4.8, 0.6, 9, 3, 0.14);
  kit.box(accent, [0.8, 9, 3.4], [9.4, 9.5, 4.6]);
  for (let i = 0; i < 4; i++)
    kit.cylinder(i % 2 ? accent : body, [5, 1 + i * 0.75, 4], 2.4 - i * 0.35, 0.7, { sides: 20 });
  kit.animate(
    "slide",
    [0, 0, 0],
    (head) => {
      head.box(body, [3, 7.6, 3.2], [4.6, 9, 4.8]);
      head.cylinder(accent, [3.8, 7.2, 4], 0.5, 0.8, { top: 0.6, sides: 10 });
      head.sphere(light, [3.8, 6.6, 4], 0.28, { surface: "glow" });
    },
    { period: 3, by: [2.4, 0, 0] },
  );
};

/** A cutting bed with a torch running its rail. */
const laserCutter: Draw = (kit, { body, accent, light }) => {
  plinth(kit, accent, 0.2, 0.6, 9.8, 7.4, 0.4);
  truss(kit, accent, 0.8, 1.4, 9.2, 6.6, 0.4, 2.2, 1, 0.18);
  kit.box(body, [0.6, 2.2, 1.2], [9.4, 2.8, 6.8]);
  for (let z = 2; z < 6.4; z += 0.8) kit.box(accent, [1.2, 2.75, z], [8.8, 2.86, z + 0.22]);
  for (const x of [0.6, 8.8]) kit.box(accent, [x, 2.8, 3], [x + 0.6, 5.2, 3.8]);
  kit.box(accent, [0.6, 5.2, 3], [9.4, 5.8, 3.8]);
  kit.animate(
    "slide",
    [0, 0, 0],
    (torch) => {
      torch.box(body, [1.6, 4.6, 2.8], [3, 6.2, 4.6]);
      torch.cylinder(accent, [2.3, 4.2, 4.2], 0.3, 0.9, { top: 0.5, sides: 8 });
      torch.cylinder(light, [2.3, 3.3, 4.2], 0.1, 1.1, { surface: "glow", sides: 6 });
      torch.sphere(light, [2.3, 2.85, 4.2], 0.4, { surface: "glow", detail: 1 });
    },
    { period: 2.5, by: [5.4, 0, 0] },
  );
};

/** A strongroom shut with a great wheel and a padlock shackle. */
const vpn: Draw = (kit, { body, accent, light }) => {
  plinth(kit, accent, 1, 0.8, 9, 7.2);
  kit.box(body, [1.8, 0.6, 1.8], [8.2, 6.6, 5.4]);
  kit.box(accent, [1.6, 6.6, 1.6], [8.4, 7.1, 5.6]);
  kit.tube(
    accent,
    [
      [3.4, 7, 3.6],
      [3.4, 8.6, 3.6],
      [5, 9.6, 3.6],
      [6.6, 8.6, 3.6],
      [6.6, 7, 3.6],
    ],
    0.45,
  );
  kit.cylinder(accent, [5, 3.6, 5.5], 2.4, 0.3, { axis: "z", sides: 24 });
  kit.cylinder(body, [5, 3.6, 5.7], 2, 0.3, { axis: "z", sides: 24 });
  flywheel(kit, accent, light, [5, 3.6, 6.1], 1.4, 6);
  stripes(kit, accent, 1.8, 0.7, 8.2, 1.5, 5.4, 0.5);
  lamp(kit, accent, light, [7.4, 7.1, 4.6], 0.35, 1.4);
};

/** A transfer station: loads come in on one belt and leave on another. */
const proxy: Draw = (kit, { body, accent, light }) => {
  plinth(kit, accent, 0.2, 0.6, 9.8, 7.4, 0.4);
  kit.box(body, [3.4, 0.4, 1.4], [6.6, 6.6, 4]);
  kit.box(accent, [3.2, 6.6, 1.2], [6.8, 7, 4.2]);
  belt(kit, accent, body, 0.3, 9.7, 4.6, 6.6, 2);
  belt(kit, accent, body, 0.3, 9.7, 1.6, 3.2, 4.8);
  kit.animate("slide", [0, 0, 0], (load) => crate(load, accent, light, [0.8, 2.2, 5], 1.3, 1, 1.2), {
    period: 3,
    by: [7, 0, 0],
  });
  kit.animate("slide", [0, 0, 0], (load) => crate(load, accent, light, [8, 5, 1.8], 1.1, 0.9, 1.1), {
    period: 2.6,
    by: [-7, 0, 0],
  });
  lamp(kit, accent, light, [5, 7, 2.6], 0.45, 1.2);
};

/** A great main running through a bolted sleeve. */
const tunnel: Draw = (kit, { body, accent, light }) => {
  plinth(kit, accent, 0, 0.4, 10, 7.6, 0.4);
  for (const x of [1.4, 8.6]) kit.box(accent, [x - 0.6, 0.4, 2], [x + 0.6, 2, 6]);
  kit.cylinder(body, [5, 3.6, 4], 2.4, 9.4, { axis: "x", sides: 28 });
  for (const x of [0.5, 2.8, 7.2, 9.5]) {
    kit.cylinder(accent, [x, 3.6, 4], 2.75, 0.45, { axis: "x", sides: 28 });
  }
  kit.cylinder(accent, [9.75, 3.6, 4], 1.8, 0.1, { axis: "x", sides: 28 });
  kit.box(accent, [3.4, 3, 6.25], [6.6, 4.4, 6.5]);
  kit.animate("slide", [0, 0, 0], (pulse) => pulse.box(light, [3.5, 3.4, 6.45], [4.3, 4, 6.58], { surface: "glow" }), {
    period: 1.4,
    by: [2.2, 0, 0],
  });
  valve(kit, accent, [5, 6.6, 4], 1.1, 4);
  ladder(kit, accent, 1.6, 6.9, 0.4, 3.8);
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
