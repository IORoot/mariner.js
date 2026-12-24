/** Network equipment, workshop machines, and the services that have no box of their own. */
import { feet, type Gadget, lamp, vents } from "./brush.ts";

type Point = readonly [number, number, number];

const accessPoint: Gadget = {
  size: [8, 3, 8],
  draw(b, p) {
    b.cylinder(p.dark, [4, 0.2, 4], 3, 0.4);
    b.cylinder(p.body, [4, 0.95, 4], 3.95, 1.2);
    b.ring(p.metal, [4, 1.5, 4], 3.75, 0.14);
    b.cylinder(p.body, [4, 1.85, 4], 3.1, 0.6);
    b.cylinder(p.accent, [4, 2.25, 4], 2.1, 0.25);
    b.cylinder(p.body, [4, 2.45, 4], 1.5, 0.25);
    b.cylinder(p.metal, [4, 2.65, 4], 0.55, 0.2);
    b.move("blink", [4, 2.4, 4], (halo) => halo.ring(p.light, [4, 2.4, 4], 1.85, 0.16, { glow: true }), {
      period: 2.4,
    });
    // Waves going out from the crown.
    [0.7, 1.05, 1.4].forEach((radius, i) => {
      b.move("throb", [4, 2.82, 4], (wave) => wave.ring(p.blue, [4, 2.82, 4], radius, 0.07, { glow: true }), {
        period: 1 + i * 0.4,
      });
    });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      b.cylinder(p.dark, [4 + 2.6 * Math.cos(a), 2.18, 4 + 2.6 * Math.sin(a)], 0.14, 0.1);
    }
    for (let i = 0; i < 3; i++)
      lamp(b, [p.green, p.green, p.amber][i]!, [3.3 + i * 0.55, 0.8, 7.8], [3.65 + i * 0.55, 1.1, 8], 0.7 + i * 0.5);
  },
};

const patchPanel: Gadget = {
  size: [12, 4, 3],
  draw(b, p) {
    b.box(p.body, [0.6, 0, 0.2], [11.4, 4, 2.3], { bevel: 0.2 });
    // Rack ears, screwed at both ends.
    for (const x of [0, 11.2]) {
      b.box(p.metal, [x, 0.1, 1.9], [x + 0.8, 3.9, 2.4], { bevel: 0.1 });
      for (const y of [0.7, 3.3]) b.cylinder(p.dark, [x + 0.4, y, 2.45], 0.24, 0.12, { axis: "z" });
    }
    const jacks = [p.blue, p.amber, p.green, p.red, p.blue, p.white];
    jacks.forEach((jack, column) => {
      const x = 1.1 + column * 1.68;
      for (const [row, y] of [0.5, 2.05].entries()) {
        b.box(p.metal, [x, y, 2.3], [x + 1.35, y + 1.05, 2.45], { bevel: 0.06 });
        b.box(p.dark, [x + 0.2, y + 0.18, 2.4], [x + 1.15, y + 0.87, 2.55], { bevel: 0 });
        lamp(
          b,
          (column + row) % 3 === 0 ? p.amber : p.green,
          [x + 0.05, y + 0.88, 2.45],
          [x + 0.35, y + 1.05, 2.58],
          0.35 + ((column * 5 + row * 3) % 7) * 0.17,
        );
      }
      b.box(jack, [x + 0.1, 3.3, 2.3], [x + 1.25, 3.6, 2.42], { bevel: 0 });
    });
    for (const [from, to, colour, y] of [
      [0, 2, p.blue, 1],
      [1, 4, p.amber, 2.55],
      [3, 5, p.red, 1],
    ] as const) {
      const [x0, x1] = [1.77 + from * 1.68, 1.77 + to * 1.68];
      const low: Point = [(x0 + x1) / 2, 0.2, 2.85];
      for (const x of [x0, x1]) b.box(colour, [x - 0.28, y - 0.22, 2.5], [x + 0.28, y + 0.22, 2.85], { bevel: 0.08 });
      b.beam(colour, [x0, y, 2.8], low, 0.2);
      b.beam(colour, low, [x1, y, 2.8], 0.2);
    }
  },
};

const ups: Gadget = {
  size: [6, 8, 8],
  draw(b, p) {
    feet(b, p.dark, 0.3, 0.3, 5.7, 7.3, 0.35);
    b.box(p.body, [0.1, 0.3, 0], [5.9, 7.7, 7.4], { bevel: 0.55 });
    b.box(p.accent, [0.1, 7.3, 0.3], [5.9, 8, 7], { bevel: 0.3 });
    b.box(p.dark, [0.7, 0.8, 7.35], [5.3, 7, 7.65], { bevel: 0.15 });
    b.screen(p.blue, [3, 5.85, 7.72], 3.6, 1.7);
    // The charge gauge filling up.
    for (let i = 0; i < 5; i++) {
      const x = 1.1 + i * 0.78;
      b.box(p.metal, [x, 4.2, 7.6], [x + 0.6, 4.7, 7.72], { bevel: 0 });
      lamp(b, i < 3 ? p.green : i === 3 ? p.amber : p.red, [x + 0.05, 4.25, 7.7], [x + 0.55, 4.65, 7.8], 1 + i * 0.5);
    }
    b.ring(p.light, [3, 3.3, 7.7], 0.55, 0.1, { axis: "z", glow: true });
    b.cylinder(p.metal, [3, 3.3, 7.7], 0.35, 0.25, { axis: "z" });
    vents(b, p.metal, [1.2, 1.1, 7.6], [4.8, 1.4, 7.75], 4, 0.45, "y");
    // Side fan, outlets on top.
    b.cylinder(p.dark, [5.9, 3, 3.5], 1.5, 0.08, { axis: "x" });
    b.move("spin", [5.93, 3, 3.5], (fan) => fan.box(p.metal, [5.92, 2.8, 2.2], [5.97, 3.2, 4.8], { bevel: 0 }), {
      period: 1,
    });
    b.ring(p.metal, [5.92, 3, 3.5], 1.45, 0.07, { axis: "x" });
    for (let i = 0; i < 3; i++) {
      b.box(p.metal, [1.6, 7.9, 1.2 + i * 1.8], [4.4, 8, 2.4 + i * 1.8], { bevel: 0.03 });
      for (const x of [2.3, 3.4]) b.box(p.dark, [x, 7.96, 1.6 + i * 1.8], [x + 0.35, 8, 2 + i * 1.8], { bevel: 0 });
    }
  },
};

const printer: Gadget = {
  size: [10, 7, 8],
  draw(b, p) {
    feet(b, p.dark, 0.4, 0.4, 9.6, 6.6, 0.3);
    b.box(p.body, [0, 0.25, 0], [10, 3.8, 7], { bevel: 0.55 });
    b.box(p.accent, [0.05, 1, 0.05], [9.95, 1.5, 7.05], { bevel: 0.15 });
    b.box(p.accent, [0.5, 3.75, 1.2], [9.5, 4.6, 6], { bevel: 0.25 });
    b.box(p.metal, [1, 4.55, 1.6], [8.9, 4.75, 4.8], { bevel: 0.05 });
    // Paper in the feed, lines printed on the sheet coming out.
    b.box(p.metal, [1.7, 3.8, 0.2], [8.3, 5.6, 0.55], { bevel: 0.08 });
    b.box(p.white, [2.1, 3.9, 0.55], [7.9, 7, 0.75], { bevel: 0.03 });
    b.box(p.dark, [1.6, 1.7, 6.9], [8.4, 2.6, 7.15], { bevel: 0.05 });
    b.box(p.dark, [2, 1.25, 7], [8, 1.55, 8], { bevel: 0.08 });
    b.move(
      "slide",
      [5, 1.62, 7],
      (sheet) => {
        sheet.box(p.white, [2.5, 1.55, 6.6], [7.5, 1.68, 7.5], { bevel: 0 });
        [p.blue, p.dark, p.red].forEach((ink, i) => {
          sheet.box(ink, [3, 1.66, 6.75 + i * 0.23], [6.8 - i, 1.71, 6.85 + i * 0.23], { bevel: 0 });
        });
      },
      { period: 2.4, by: [0, 0, 0.45] },
    );
    // Control panel with its little screen and keys.
    b.box(p.dark, [5.4, 4.55, 5], [9.3, 4.8, 5.95], { bevel: 0.08 });
    b.box(p.blue, [5.6, 4.75, 5.15], [7.2, 4.9, 5.8], { bevel: 0, glow: true });
    [p.green, p.amber, p.red].forEach((key, i) => {
      b.cylinder(key, [7.7 + i * 0.55, 4.85, 5.48], 0.22, 0.15);
    });
    lamp(b, p.green, [0.6, 2.9, 6.95], [1.2, 3.3, 7.1], 0.9);
    // Ink wells showing through the front.
    [p.blue, p.red, p.amber, p.dark].forEach((ink, i) => {
      b.box(ink, [6.4 + i * 0.6, 2.9, 6.95], [6.85 + i * 0.6, 3.45, 7.08], { bevel: 0.05 });
    });
  },
};

/** The mast's corners in order round it: which side of each axis. */
const CORNERS = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
] as const;

const cellTower: Gadget = {
  size: [10, 14, 10],
  draw(b, p) {
    for (const x of [0, 7.8]) {
      for (const z of [0, 7.8]) {
        b.box(p.accent, [x, 0, z], [x + 2.2, 1.3, z + 2.2], { bevel: 0.3 });
        b.box(p.metal, [x + 0.45, 1.25, z + 0.45], [x + 1.75, 1.65, z + 1.75], { bevel: 0.1 });
      }
    }
    const leg = ([east, south]: (typeof CORNERS)[number], y: number): Point => {
      const inset = 1.1 + ((y - 1.6) / 8.8) * 3.4;
      return [east ? 10 - inset : inset, y, south ? 10 - inset : inset];
    };
    CORNERS.forEach((corner, i) => {
      const next = CORNERS[(i + 1) % 4]!;
      // Red and white bands, as a mast is painted.
      [1.6, 3.8, 6, 8.2].forEach((y, band) => {
        b.beam(band % 2 ? p.white : p.red, leg(corner, y), leg(corner, y + 2.2), 0.55);
      });
      for (const [from, to] of [
        [2.2, 4.8],
        [4.8, 7.4],
        [7.4, 9.6],
      ] as const) {
        b.beam(p.metal, leg(corner, to), leg(next, to), 0.28);
        b.beam(p.metal, leg(corner, from), leg(next, to), 0.2);
        b.beam(p.metal, leg(next, from), leg(corner, to), 0.2);
      }
    });
    // Panel antennae on a collar below the peak.
    b.ring(p.dark, [5, 9, 5], 1.5, 0.15);
    for (const [x, z] of [
      [5, 6.6],
      [6.6, 5],
      [3.4, 5],
      [5, 3.4],
    ] as const)
      b.box(p.white, [x - 0.25, 8.2, z - 0.25], [x + 0.25, 10, z + 0.25], { bevel: 0.1 });
    // A cabinet between the footings.
    b.box(p.metal, [3.7, 0, 3.7], [6.3, 2, 6.3], { bevel: 0.2 });
    vents(b, p.dark, [4, 0.5, 6.25], [4.3, 1.5, 6.4], 3, 0.5);
    lamp(b, p.green, [5.6, 1.4, 6.25], [6, 1.7, 6.4], 0.8);

    b.cylinder(p.dark, [5, 10.3, 5], 0.8, 0.6);
    b.ball(p.amber, [5, 11.7, 5], 1.6);
    b.move("blink", [5, 11.7, 5], (flash) => flash.ball(p.amber, [5, 11.7, 5], 1.62, { glow: true }), { period: 1.2 });
    // The signal arcs, in the plane that faces the isometric view, pulsing outwards.
    const spread = Math.PI * 0.16;
    for (const side of [-1, 1]) {
      [2.8, 4].forEach((radius, n) => {
        const at = (i: number): Point => {
          const angle = -spread + (i / 6) * spread * 2;
          const across = (side * radius * Math.cos(angle)) / Math.SQRT2;
          return [5 + across, 11.7 + radius * Math.sin(angle), 5 - across];
        };
        b.move(
          "throb",
          [5, 11.7, 5],
          (arc) => {
            for (let i = 0; i < 6; i++) arc.beam(p.blue, at(i), at(i + 1), 0.5);
          },
          { period: 1 + n * 0.35 },
        );
      });
    }
  },
};

const satelliteDish: Gadget = {
  size: [8, 9, 8],
  draw(b, p) {
    b.box(p.dark, [1.2, 0, 1.2], [6.8, 0.6, 6.8], { bevel: 0.25 });
    for (const [x, z] of [
      [1.8, 1.8],
      [6.2, 1.8],
      [1.8, 6.2],
      [6.2, 6.2],
    ] as const)
      b.cylinder(p.metal, [x, 0.65, z], 0.3, 0.2);
    b.cylinder(p.accent, [4, 1.1, 4], 1.4, 1);
    b.cylinder(p.metal, [4, 2.8, 4], 0.55, 3);
    b.box(p.dark, [3.2, 3.8, 3.2], [4.8, 4.8, 4.2], { bevel: 0.3 });
    // The dish hunts for its satellite.
    b.move(
      "sweep",
      [4, 5.6, 4],
      (dish) => {
        dish.cylinder(p.body, [4, 5.6, 4], 3.5, 0.45, { axis: "z", tilt: -0.6 });
        dish.cylinder(p.metal, [4, 5.74, 4.2], 3, 0.25, { axis: "z", tilt: -0.6 });
        dish.cylinder(p.body, [4, 5.82, 4.32], 2.2, 0.18, { axis: "z", tilt: -0.6 });
        dish.cylinder(p.red, [4, 5.89, 4.42], 0.8, 0.14, { axis: "z", tilt: -0.6 });
        for (const x of [2, 6]) dish.beam(p.dark, [x, 4.6, 5], [4, 7.3, 7], 0.2);
        dish.beam(p.dark, [4, 3, 6], [4, 7.3, 7], 0.25);
        dish.ball(p.dark, [4, 7.4, 6.9], 0.55);
        lamp(dish, p.green, [3.8, 7.9, 6.7], [4.2, 8.3, 7.1], 0.8);
      },
      { period: 8 },
    );
    lamp(b, p.amber, [3.6, 0.9, 5.3], [4.4, 1.3, 5.45], 1.6);
  },
};

const deskPhone: Gadget = {
  size: [8, 4, 7],
  draw(b, p) {
    feet(b, p.dark, 0.3, 0.3, 7.7, 6.7, 0.25);
    b.box(p.body, [0, 0.2, 0], [8, 1.6, 7], { bevel: 0.45 });
    b.box(p.accent, [2.45, 1.55, 0.1], [2.7, 1.65, 6.9], { bevel: 0 });
    for (const z of [0.5, 4.7]) b.box(p.dark, [0.3, 1.5, z], [2.2, 3, z + 1.8], { bevel: 0.45 });
    b.box(p.dark, [0.55, 2.7, 1.2], [1.95, 3.8, 5.8], { bevel: 0.45 });
    vents(b, p.metal, [0.8, 2.95, 5.6], [1, 3, 6.2], 4, 0.25);
    // The curly lead.
    for (let i = 0; i < 6; i++)
      b.ring(p.dark, [0.45 + (i % 2) * 0.12, 0.75, 7 - 0.35 - i * 0.02], 0.22, 0.07, { axis: i % 2 ? "x" : "z" });
    b.box(p.body, [2.9, 1.5, 0.4], [7.7, 2.6, 3], { bevel: 0.3 });
    b.box(p.dark, [3.2, 2.5, 0.7], [7.4, 2.75, 2.7], { bevel: 0.05 });
    b.box(p.blue, [3.45, 2.7, 0.9], [7.15, 2.82, 2.5], { bevel: 0, glow: true });
    for (let i = 0; i < 3; i++)
      b.box(p.white, [3.7, 2.8, 1.15 + i * 0.45], [6.4 - i * 0.7, 2.86, 1.35 + i * 0.45], { bevel: 0, glow: true });
    for (let row = 0; row < 3; row++) {
      for (let column = 0; column < 3; column++) {
        const [x, z] = [3 + column * 1.15, 3.4 + row * 1.05];
        b.box(p.metal, [x, 1.55, z], [x + 0.85, 1.9, z + 0.7], { bevel: 0.1 });
      }
    }
    [p.green, p.amber, p.red].forEach((key, i) => {
      b.box(key, [6.55, 1.55, 3.4 + i * 1.05], [7.6, 1.85, 4.1 + i * 1.05], { bevel: 0.1 });
    });
    b.move("blink", [7.2, 2.8, 0.7], (ring) => ring.ball(p.red, [7.2, 2.75, 0.75], 0.35, { glow: true }), {
      period: 0.6,
    });
  },
};

const iotHub: Gadget = {
  size: [6, 4, 6],
  draw(b, p) {
    b.box(p.dark, [0.5, 0, 0.5], [5.5, 0.5, 5.5], { bevel: 0.2 });
    b.box(p.body, [0, 0.35, 0], [6, 2.8, 6], { bevel: 1.2 });
    b.box(p.accent, [0.02, 1.3, 0.02], [5.98, 1.7, 5.98], { bevel: 0.18 });
    b.cylinder(p.dark, [3, 2.8, 3], 2.1, 0.2);
    b.cylinder(p.metal, [3, 3.05, 3], 0.9, 0.5);
    b.ball(p.light, [3, 3.4, 3], 0.45, { glow: true });
    // Lights going round, one to each thing it talks to.
    b.move(
      "spin",
      [3, 3, 3],
      (orbit) => {
        [p.blue, p.green, p.amber, p.red].forEach((colour, i) => {
          const a = (i / 4) * Math.PI * 2;
          orbit.ball(colour, [3 + 1.5 * Math.cos(a), 3.05, 3 + 1.5 * Math.sin(a)], 0.33, { glow: true });
        });
      },
      { period: 3 },
    );
    b.ring(p.metal, [3, 2.92, 3], 1.5, 0.08);
    b.move("throb", [3, 3.7, 3], (wave) => wave.ring(p.blue, [3, 3.7, 3], 0.75, 0.07, { glow: true }), { period: 1.2 });
    for (let i = 0; i < 3; i++)
      lamp(b, [p.green, p.blue, p.amber][i]!, [2.2 + i * 0.65, 0.75, 5.85], [2.6 + i * 0.65, 1.05, 6], 0.8 + i * 0.4);
  },
};

const gamesConsole: Gadget = {
  size: [10, 4, 8],
  draw(b, p) {
    feet(b, p.dark, 0.5, 0.5, 9.5, 4.3, 0.3);
    b.box(p.body, [0.3, 0.25, 0.3], [9.7, 1.7, 4.5], { bevel: 0.35 });
    b.box(p.dark, [0.7, 1.65, 0.6], [9.3, 2.1, 4.2], { bevel: 0.1 });
    b.box(p.white, [0.3, 2.05, 0.3], [9.7, 3.4, 4.5], { bevel: 0.45 });
    b.box(p.dark, [4.4, 0.9, 4.4], [8.8, 1.15, 4.6], { bevel: 0 });
    b.move(
      "blink",
      [5, 1.9, 4.4],
      (bar) => bar.box(p.blue, [0.8, 1.75, 4.15], [9.2, 2, 4.35], { glow: true, bevel: 0 }),
      { period: 3.4 },
    );
    vents(b, p.dark, [1.6, 3.35, 1], [2.1, 3.45, 2.8], 4, 0.8);
    b.cylinder(p.dark, [7.3, 3.4, 2.3], 1.2, 0.06);
    b.move(
      "spin",
      [7.3, 3.45, 2.3],
      (disc) => {
        disc.cylinder(p.metal, [7.3, 3.45, 2.3], 1.05, 0.05);
        disc.box(p.blue, [7.2, 3.47, 1.4], [7.4, 3.5, 2.1], { bevel: 0 });
      },
      { period: 1.5 },
    );
    lamp(b, p.green, [1.2, 0.9, 4.45], [1.9, 1.2, 4.6], 1.8);
    // The pad, its lead running back to the console.
    b.beam(p.dark, [5, 0.9, 5.6], [5.8, 0.6, 4.5], 0.18);
    b.box(p.accent, [2, 0.2, 5.4], [8, 1.3, 7.2], { bevel: 0.45 });
    for (const x of [1.5, 6.7]) b.box(p.accent, [x, 0, 5.9], [x + 1.8, 1.15, 7.9], { bevel: 0.5 });
    for (const x of [3.7, 5.6]) {
      b.cylinder(p.dark, [x, 1.4, 6.7], 0.25, 0.3);
      b.cylinder(p.dark, [x, 1.65, 6.7], 0.45, 0.2);
    }
    b.box(p.dark, [1.95, 1.2, 6.45], [3.05, 1.35, 6.75], { bevel: 0 });
    b.box(p.dark, [2.35, 1.2, 6.05], [2.65, 1.35, 7.15], { bevel: 0 });
    [
      [p.green, 7.35, 7],
      [p.red, 7.8, 6.55],
      [p.blue, 6.9, 6.55],
      [p.amber, 7.35, 6.1],
    ].forEach(([colour, x, z]) => {
      b.cylinder(colour as string, [x as number, 1.3, z as number], 0.24, 0.18);
    });
    lamp(b, p.blue, [4.7, 1.25, 5.7], [5.3, 1.4, 5.95], 1.1);
  },
};

const printer3d: Gadget = {
  size: [10, 11, 10],
  draw(b, p) {
    feet(b, p.dark, 0.3, 0.3, 9.7, 9.6, 0.35);
    b.box(p.body, [0, 0.3, 0], [10, 1.6, 9.7], { bevel: 0.35 });
    b.box(p.dark, [1.4, 1.55, 1.4], [8.6, 1.9, 8.6], { bevel: 0.08 });
    b.box(p.metal, [1.7, 1.85, 1.7], [8.3, 2.05, 8.3], { bevel: 0.03 });
    for (const x of [2, 7.6]) for (const z of [2, 7.6]) b.cylinder(p.amber, [x + 0.2, 2.1, z + 0.2], 0.22, 0.1);
    for (const x of [0.3, 8.7]) {
      b.box(p.accent, [x, 1.6, 4.5], [x + 1, 10.4, 5.5], { bevel: 0.2 });
      b.cylinder(p.metal, [x + 0.5, 6, 5.6], 0.18, 8);
      b.box(p.dark, [x - 0.1, 1.55, 4.3], [x + 1.1, 2.5, 5.7], { bevel: 0.2 });
    }
    b.box(p.accent, [0.3, 10, 4.5], [9.7, 11, 5.5], { bevel: 0.25 });
    b.box(p.metal, [1.3, 7, 4.7], [8.7, 7.45, 5.3], { bevel: 0.1 });
    // The head runs along its rail, the hot end glowing.
    b.move(
      "slide",
      [5, 7, 5],
      (head) => {
        head.box(p.dark, [3, 6.3, 4.2], [4.8, 8, 5.9], { bevel: 0.25 });
        head.cylinder(p.metal, [3.9, 6.05, 5], 0.3, 0.5);
        head.ball(p.amber, [3.9, 5.75, 5], 0.2, { glow: true });
        head.cylinder(p.blue, [3.9, 7.2, 5.95], 0.45, 0.1, { axis: "z" });
      },
      { period: 1.8, by: [2.2, 0, 0] },
    );
    // The print, layer on layer.
    [p.light, p.accent, p.light, p.accent, p.light, p.accent].forEach((colour, i) => {
      const inset = i * 0.25;
      b.box(colour, [3.2 + inset, 2.05 + i * 0.55, 3.2 + inset], [6.8 - inset, 2.6 + i * 0.55, 6.8 - inset], {
        bevel: 0.08,
      });
    });
    // The spool of filament above, turning.
    b.move(
      "roll",
      [7.6, 9.1, 3.9],
      (spool) => {
        spool.cylinder(p.red, [7.6, 9.1, 3.9], 0.9, 0.7, { axis: "z" });
        spool.cylinder(p.dark, [7.6, 9.1, 4.35], 1.2, 0.15, { axis: "z" });
        spool.box(p.metal, [7.45, 8.1, 4.4], [7.75, 10.1, 4.5], { bevel: 0 });
      },
      { period: 4 },
    );
    b.beam(p.red, [6.8, 9, 4], [4.2, 8, 5], 0.12);
    b.box(p.dark, [1, 0.5, 9.65], [4.2, 1.45, 9.85], { bevel: 0.05 });
    b.box(p.blue, [1.3, 0.7, 9.8], [3.2, 1.25, 9.95], { bevel: 0, glow: true });
    b.cylinder(p.metal, [5.2, 0.95, 9.8], 0.4, 0.3, { axis: "z" });
    lamp(b, p.green, [7.6, 0.7, 9.65], [8.4, 1.1, 9.9]);
  },
};

const laserCutter: Gadget = {
  size: [12, 6, 9],
  draw(b, p) {
    feet(b, p.dark, 0.4, 0.4, 11.6, 8.6, 0.4);
    b.box(p.body, [0, 0.35, 0], [12, 4, 8.8], { bevel: 0.45 });
    b.box(p.accent, [0.05, 2.9, 0.05], [11.95, 3.4, 8.85], { bevel: 0.15 });
    b.box(p.dark, [0.8, 3.95, 1], [11.2, 4.2, 6.6], { bevel: 0 });
    vents(b, p.metal, [1.2, 4.15, 1.2], [1.4, 4.25, 6.4], 16, 0.62);
    // The work: a sheet with a shape half cut in it.
    b.box("#c8955a", [2.6, 4.2, 1.9], [9.4, 4.4, 5.8], { bevel: 0.03 });
    for (const [from, to] of [
      [
        [4, 2.6],
        [8, 2.6],
      ],
      [
        [8, 2.6],
        [8, 5],
      ],
      [
        [8, 5],
        [5.7, 3.7],
      ],
    ] as const)
      b.beam(p.dark, [from[0], 4.42, from[1]], [to[0], 4.42, to[1]], 0.12);
    // The lid standing open, its window tinted.
    b.box(p.accent, [0, 3.95, 0], [12, 6, 0.6], { bevel: 0.2 });
    b.box(p.amber, [1, 4.4, 0.55], [11, 5.65, 0.72], { bevel: 0 });
    b.beam(p.white, [2, 4.5, 0.75], [3.4, 5.5, 0.75], 0.14);
    for (const x of [0.8, 11.2]) b.box(p.metal, [x - 0.2, 4.2, 1], [x + 0.2, 5, 6.5], { bevel: 0.08 });
    // The gantry runs back and forth, the beam under its head.
    b.move(
      "slide",
      [6, 5, 3.6],
      (gantry) => {
        gantry.box(p.metal, [0.8, 4.95, 3.4], [11.2, 5.3, 3.8], { bevel: 0.05 });
        gantry.box(p.dark, [5, 4.85, 3.1], [6.4, 5.8, 4.2], { bevel: 0.2 });
        gantry.cylinder(p.red, [5.7, 4.65, 3.7], 0.14, 0.5, { glow: true });
        lamp(gantry, p.amber, [5.45, 4.4, 3.45], [5.95, 4.6, 3.95], 0.18);
      },
      { period: 3, by: [0, 0, 1.4] },
    );
    b.box(p.dark, [7.6, 3.95, 7], [11.4, 4.35, 8.6], { bevel: 0.12 });
    b.box(p.blue, [7.9, 4.3, 7.25], [9.6, 4.45, 8.35], { bevel: 0, glow: true });
    b.cylinder(p.red, [10.6, 4.45, 7.8], 0.45, 0.3);
    lamp(b, p.green, [9.8, 4.3, 7.3], [10.05, 4.45, 7.55], 0.8);
    vents(b, p.dark, [1, 1, 8.75], [1.5, 2.4, 8.9], 5, 0.9);
    b.box(p.amber, [7.4, 1.2, 8.75], [9.2, 2.3, 8.88], { bevel: 0.05 });
    b.box(p.dark, [8.15, 1.45, 8.85], [8.45, 2.05, 8.92], { bevel: 0 });
  },
};

const vpn: Gadget = {
  size: [8, 10, 6],
  draw(b, p) {
    b.box(p.dark, [0.6, 0, 0.6], [7.4, 0.45, 5.4], { bevel: 0.2 });
    b.box(p.metal, [1.1, 0.4, 1], [6.9, 0.9, 5], { bevel: 0.2 });
    b.box(p.accent, [1, 0.85, 1.6], [7, 6, 4.4], { bevel: 0.8 });
    b.box(p.metal, [0.9, 5.3, 1.5], [7.1, 5.7, 4.5], { bevel: 0.15 });
    b.box(p.metal, [0.9, 1.3, 1.5], [7.1, 1.7, 4.5], { bevel: 0.15 });
    for (const x of [2.1, 5.9]) {
      b.cylinder(p.metal, [x, 6.75, 3], 0.55, 1.6);
      b.cylinder(p.dark, [x, 6.1, 3], 0.75, 0.3);
    }
    for (let i = 0; i < 8; i++) {
      const at = (n: number): Point => [
        4 + 1.9 * Math.cos((n / 8) * Math.PI),
        7.45 + 1.9 * Math.sin((n / 8) * Math.PI),
        3,
      ];
      b.beam(p.metal, at(i), at(i + 1), 1);
    }
    b.cylinder(p.metal, [4, 3.8, 4.4], 1.1, 0.2, { axis: "z" });
    b.cylinder(p.dark, [4, 3.95, 4.55], 0.65, 0.2, { axis: "z" });
    b.box(p.dark, [3.72, 2.3, 4.4], [4.28, 3.7, 4.68], { bevel: 0 });
    // Secured traffic circling the lock.
    b.move(
      "spin",
      [4, 3, 3],
      (orbit) => {
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          orbit.box(
            i % 2 ? p.green : p.blue,
            [3.75 + 3.3 * Math.cos(a), 2.8, 2.75 + 2.5 * Math.sin(a)],
            [4.25 + 3.3 * Math.cos(a), 3.3, 3.25 + 2.5 * Math.sin(a)],
            { glow: true, bevel: 0.1 },
          );
        }
      },
      { period: 6 },
    );
    lamp(b, p.green, [5.7, 4.6, 4.35], [6.3, 5.1, 4.55], 1.2);
    for (const x of [1.6, 6.4]) for (const y of [2.2, 4.8]) b.cylinder(p.dark, [x, y, 4.42], 0.18, 0.12, { axis: "z" });
  },
};

const proxy: Gadget = {
  size: [10, 8, 8],
  draw(b, p) {
    feet(b, p.dark, 2.7, 1, 7.3, 7, 0.35);
    b.box(p.body, [2.5, 0.3, 0.8], [7.5, 5.8, 7.2], { bevel: 0.55 });
    b.box(p.accent, [2.45, 4.6, 0.75], [7.55, 5.1, 7.25], { bevel: 0.18 });
    b.box(p.dark, [3, 0.8, 7.1], [7, 4, 7.4], { bevel: 0.1 });
    b.screen(p.blue, [5, 3.1, 7.45], 3.4, 1.4);
    for (let i = 0; i < 4; i++) {
      b.box(p.metal, [3.4 + i * 0.85, 1.15, 7.35], [4 + i * 0.85, 1.75, 7.5], { bevel: 0.05 });
      lamp(b, i % 2 ? p.amber : p.green, [3.45 + i * 0.85, 1.9, 7.35], [3.95 + i * 0.85, 2.15, 7.5], 0.4 + i * 0.27);
    }
    vents(b, p.dark, [7.45, 1.2, 1.6], [7.6, 3.8, 2], 6, 0.85, "z");
    for (const z of [2.7, 5.3]) b.box(p.metal, [4.4, 5.7, z - 0.25], [5.6, 6.5, z + 0.25], { bevel: 0.1 });
    // One arrow each way, packets running along them.
    b.slab(
      p.green,
      [
        [0, 2],
        [7, 2],
        [7, 1.2],
        [10, 2.7],
        [7, 4.2],
        [7, 3.4],
        [0, 3.4],
      ],
      6.4,
      7.1,
      "y",
    );
    b.slab(
      p.amber,
      [
        [10, 4.6],
        [3, 4.6],
        [3, 3.9],
        [0, 5.3],
        [3, 6.8],
        [3, 6],
        [10, 6],
      ],
      6.4,
      7.1,
      "y",
    );
    for (const start of [0.4, 3]) {
      b.move(
        "slide",
        [start, 7.4, 2.7],
        (packet) => packet.box(p.white, [start, 7.05, 2.35], [start + 0.8, 7.75, 3.05], { bevel: 0.12 }),
        { period: 1.3, by: [3, 0, 0] },
      );
      b.move(
        "slide",
        [9.6 - start, 7.4, 5.3],
        (packet) => packet.box(p.white, [8.8 - start, 7.05, 4.95], [9.6 - start, 7.75, 5.65], { bevel: 0.12 }),
        { period: 1.3, by: [-3, 0, 0] },
      );
    }
  },
};

/** An arch's cross-section as `[z, y]`: over the outside, back along the inside. */
const arch = (width: number, height: number, thickness: number) => {
  const side = (w: number, h: number) =>
    Array.from({ length: 13 }, (_, i): [number, number] => {
      const angle = (i / 12) * Math.PI;
      return [4 + w * Math.cos(angle), h * Math.sin(angle)];
    });
  return [...side(width, height), ...side(width - thickness, height - thickness).reverse()];
};

const tunnel: Gadget = {
  size: [12, 7, 8],
  draw(b, p) {
    b.box(p.dark, [0, 0, 1.4], [12, 0.35, 6.6], { bevel: 0.1 });
    for (const z of [1.5, 6.2]) b.box(p.metal, [0, 0.3, z], [12, 0.55, z + 0.3], { bevel: 0.05 });
    for (let i = 0; i < 8; i++) b.box(p.amber, [0.3 + i * 1.5, 0.33, 3.9], [1 + i * 1.5, 0.4, 4.1], { bevel: 0 });
    b.slab(p.body, arch(3.5, 6.2, 0.8), 2, 10, "x");
    for (const x of [3.4, 5.6, 7.8]) b.slab(p.metal, arch(3.65, 6.4, 0.5), x, x + 0.45, "x");
    for (const x of [1, 9.8]) {
      b.slab(p.accent, arch(4, 7, 1.3), x, x + 1.2, "x");
      for (let i = 1; i < 6; i++) {
        const a = (i / 6) * Math.PI;
        b.ball(p.metal, [x + 1.2, 6.35 * Math.sin(a), 4 + 3.35 * Math.cos(a)], 0.2);
      }
    }
    // Lamps along the ridge, lighting in turn towards the far mouth.
    for (let i = 0; i < 4; i++)
      lamp(b, p.green, [3.9 + i * 1.6, 6.15, 3.75], [4.7 + i * 1.6, 6.5, 4.25], 0.6 + i * 0.15);
    b.cylinder(p.light, [6, 1.4, 4], 0.22, 12, { axis: "x", glow: true });
    for (const [x, colour, period] of [
      [0.1, p.blue, 1.2],
      [8.6, p.amber, 1.5],
      [10.6, p.white, 0.9],
    ] as const) {
      b.move(
        "slide",
        [x, 1.4, 4],
        (packet) => packet.box(colour, [x, 0.85, 3.45], [x + 0.9, 1.95, 4.55], { glow: true, bevel: 0.25 }),
        { period, by: [0.5, 0, 0] },
      );
    }
  },
};

export const equipment: Readonly<Record<string, Gadget>> = {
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
