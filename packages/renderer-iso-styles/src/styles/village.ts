/**
 * The newer objects as things found in a picture-book village. The two drawing
 * styles share what each thing is; each builds it with its own roofs, doors and
 * windows, through a `Builder`.
 */
import type { Theme } from "@mariner/core";
import type { Kit, Point } from "../kit.ts";
import type { Model } from "../style.ts";
import { designed, type Paint } from "./design.ts";

type Plot = readonly [x0: number, z0: number, x1: number, z1: number];
type Face = "front" | "right";

export interface Builder {
  readonly wood: string;
  readonly stone: string;
  readonly dark: string;
  readonly paper: string;
  readonly leaf: string;
  /** A role's colour as this style lays it on a wall, or (deeper) on a roof. */
  wall(colour: string): string;
  trim(colour: string): string;
  ground(kit: Kit, plot: Plot, height: number): void;
  walls(kit: Kit, colour: string, min: Point, max: Point): void;
  roof(kit: Kit, colour: string, plot: Plot, y: number, rise: number, wall: string): void;
  /** `u`, `v` is the lower left corner; `at` is the face's z, or its x. */
  window(kit: Kit, face: Face, at: number, u: number, v: number, width: number, height: number, glow: string): void;
  door(kit: Kit, x: number, z: number, y: number, width: number, height: number): void;
  tree(kit: Kit, x: number, y: number, z: number, radius: number): void;
}

type Draw = (kit: Kit, b: Builder, paint: Paint) => void;

const lamp = (kit: Kit, colour: string, at: Point, radius: number, period: number) =>
  kit.animate("blink", at, (on) => on.sphere(colour, at, radius, { surface: "glow" }), { period });

/** Arcs of a signal spreading either side of `at`, seen from the front. */
const waves = (kit: Kit, colour: string, [x, y, z]: Point, radius: number, period = 1.6) =>
  kit.animate(
    "throb",
    [x, y, z],
    (rings) => {
      for (const reach of [radius, radius * 1.5]) {
        for (const side of [-1, 1]) {
          rings.tube(
            colour,
            [-0.7, 0, 0.7].map((a): Point => [x + side * Math.cos(a) * reach, y + Math.sin(a) * reach, z]),
            0.13,
          );
        }
      }
    },
    { period },
  );

/** A gear-toothed wheel, turning flat against the front. */
const wheel = (kit: Kit, b: Builder, [x, y, z]: Point, radius: number, spokes: number, period: number) =>
  kit.animate(
    "roll",
    [x, y, z],
    (part) => {
      part.torus(b.wood, [x, y, z], radius, 0.22, { axis: "z" });
      part.cylinder(b.dark, [x, y, z], radius * 0.2, 0.6, { axis: "z", sides: 8 });
      for (let i = 0; i < spokes; i++) {
        const a = (i / spokes) * Math.PI * 2;
        const [dx, dy] = [Math.cos(a) * radius, Math.sin(a) * radius];
        part.tube(
          b.wood,
          [
            [x, y, z],
            [x + dx, y + dy, z],
          ],
          0.11,
        );
        part.box(
          b.wood,
          [x + dx * 1.12 - 0.25, y + dy * 1.12 - 0.25, z - 0.35],
          [x + dx * 1.12 + 0.25, y + dy * 1.12 + 0.25, z + 0.35],
        );
      }
    },
    { period },
  );

/** A storehouse of little drawers, a lamp on each shelf. */
const nas: Draw = (kit, b, { body, accent, light }) => {
  b.ground(kit, [0.2, 0.6, 9.8, 7.4], 0.6);
  const wall = b.wall(body);
  b.walls(kit, wall, [0.8, 0.6, 1.2], [9.2, 5.6, 6.2]);
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 4; i++) {
      const [x, y] = [1.2 + i * 1.95, 1 + row * 1.5];
      kit.box(b.wood, [x, y, 6.1], [x + 1.65, y + 1.2, 6.45]);
      kit.box(b.paper, [x + 0.45, y + 0.6, 6.4], [x + 1.2, y + 0.95, 6.52]);
      kit.sphere(b.dark, [x + 0.82, y + 0.35, 6.5], 0.15);
    }
    lamp(kit, light, [9.05, 1.6 + row * 1.5, 6.4], 0.2, 1.3 + row * 0.5);
  }
  b.roof(kit, b.trim(accent), [0.8, 1.2, 9.2, 6.2], 5.6, 2.4, wall);
  b.window(kit, "right", 9.2, 2.6, 2.4, 1.4, 1.4, light);
};

/** A lighthouse calling out from its lantern. */
const wifiHotspot: Draw = (kit, b, { body, accent, light }) => {
  b.ground(kit, [2, 1, 8, 7], 0.7);
  kit.cylinder(b.stone, [5, 1.2, 4], 2.3, 1, { sides: 16 });
  const tiers = [b.wall(body), b.trim(accent)];
  for (let i = 0; i < 4; i++)
    kit.cylinder(tiers[i % 2]!, [5, 2.3 + i * 1.2, 4], 1.8 - i * 0.2, 1.2, { sides: 16, top: 1.6 - i * 0.2 });
  b.door(kit, 4.45, 5.75, 0.7, 1.1, 1.6);
  kit.cylinder(b.dark, [5, 6.65, 4], 1.45, 0.3, { sides: 16 });
  kit.cylinder(light, [5, 7.4, 4], 0.85, 1.2, { sides: 8, surface: "glow" });
  kit.cylinder(b.trim(accent), [5, 8.55, 4], 1.25, 1.1, { sides: 8, top: 0 });
  waves(kit, b.trim(accent), [5, 7.4, 4], 1.8);
  b.tree(kit, 8, 0.7, 6, 0.6);
};

/** A post house, its letters going off along the wire. */
const modem: Draw = (kit, b, { body, accent, light }) => {
  b.ground(kit, [0.2, 0.8, 9.8, 7.2], 0.5);
  const wall = b.wall(body);
  b.walls(kit, wall, [0.8, 0.5, 1.6], [6.4, 3.8, 6]);
  b.roof(kit, b.trim(accent), [0.8, 1.6, 6.4, 6], 3.8, 2.2, wall);
  b.door(kit, 1.4, 6, 0.5, 1.3, 2.3);
  b.window(kit, "front", 6, 3.6, 1.5, 1.9, 1.4, light);
  // A letter box by the road, and the wire.
  kit.box(b.wood, [7.1, 0.5, 6], [7.4, 1.8, 6.3]);
  kit.box(b.trim(accent), [6.7, 1.8, 5.8], [7.8, 2.8, 6.6], { bevel: 0.2 });
  kit.box(b.dark, [6.95, 2.3, 6.55], [7.55, 2.45, 6.66]);
  kit.cylinder(b.wood, [8.9, 3.9, 2.6], 0.22, 6.8, { sides: 8 });
  kit.box(b.wood, [8.2, 6.5, 2.45], [9.6, 6.75, 2.75]);
  kit.tube(
    b.dark,
    [
      [6.4, 5, 2.6],
      [7.6, 5.6, 2.6],
      [8.9, 6.8, 2.6],
    ],
    0.05,
  );
  kit.animate(
    "slide",
    [6.4, 5.1, 2.6],
    (post) => {
      post.box(b.paper, [6.3, 5, 2.5], [7.1, 5.55, 2.7]);
      post.line([
        [6.3, 5.55, 2.72],
        [6.7, 5.25, 2.72],
        [7.1, 5.55, 2.72],
      ]);
    },
    { period: 3, by: [1.8, 1.4, 0] },
  );
  lamp(kit, light, [6.7, 3.3, 6.2], 0.22, 1.5);
};

/** A watchtower on stilts, its spyglass turning to and fro. */
const camera: Draw = (kit, b, { body, accent, light }) => {
  b.ground(kit, [1.4, 0.8, 8.6, 7.2], 0.5);
  for (const [x, z] of [
    [2.6, 2],
    [7.4, 2],
    [2.6, 6],
    [7.4, 6],
  ] as const) {
    kit.tube(
      b.wood,
      [
        [x, 0.5, z],
        [x + (5 - x) * 0.25, 4.6, z + (4 - z) * 0.25],
      ],
      0.24,
    );
  }
  for (const z of [5.75, 2.25])
    kit.tube(
      b.wood,
      [
        [2.9, 1.4, z],
        [6.9, 3.6, z - 0.1],
      ],
      0.12,
    );
  kit.box(b.wood, [2.4, 4.6, 1.8], [7.6, 5, 6.2]);
  const wall = b.wall(body);
  b.walls(kit, wall, [3.1, 5, 2.4], [6.9, 7.2, 5.4]);
  b.roof(kit, b.trim(accent), [3.1, 2.4, 6.9, 5.4], 7.2, 1.7, wall);
  b.window(kit, "right", 6.9, 3.2, 5.6, 1.4, 1.1, light);
  kit.animate(
    "sweep",
    [5, 6, 5.2],
    (glass) => {
      glass.cylinder(b.dark, [5, 6, 6.2], 0.55, 1.6, { axis: "z", sides: 12 });
      glass.cylinder(b.trim(accent), [5, 6, 7.2], 0.75, 0.5, { axis: "z", sides: 12 });
      glass.sphere(light, [5, 6, 7.45], 0.4, { surface: "glow" });
    },
    { period: 5 },
  );
  b.tree(kit, 8.2, 0.5, 6.4, 0.55);
};

/** A puppet theatre, the show in full swing. */
const tv: Draw = (kit, b, { body, accent, light }) => {
  b.ground(kit, [0.4, 2.4, 9.6, 5.6], 0.5);
  const wall = b.wall(body);
  b.walls(kit, wall, [1, 0.5, 2.6], [9, 2.6, 5]);
  for (const x of [1, 8.2]) b.walls(kit, wall, [x, 2.6, 2.6], [x + 0.8, 6.8, 5]);
  b.walls(kit, wall, [1, 6.8, 2.6], [9, 7.4, 5]);
  b.roof(kit, b.trim(accent), [1, 2.6, 9, 5], 7.4, 1.8, wall);
  // The backdrop: sky, hills and a sun.
  kit.box(light, [1.8, 2.6, 2.8], [8.2, 6.8, 3.2], { surface: "glow" });
  kit.slab(
    b.leaf,
    [
      [1.8, 2.6],
      [8.2, 2.6],
      [8.2, 3.6],
      [6.4, 4.8],
      [4.8, 3.5],
      [3.4, 4.4],
      [1.8, 3.4],
    ],
    3.2,
    3.3,
  );
  kit.cylinder(b.paper, [7, 5.8, 3.3], 0.5, 0.1, { axis: "z" });
  for (const x of [1.8, 8.2]) {
    const way = x < 5 ? 1 : -1;
    kit.slab(
      b.trim(accent),
      [
        [x, 2.6],
        [x + way * 0.7, 2.6],
        [x + way * 0.45, 4],
        [x + way * 1.5, 6.8],
        [x, 6.8],
      ],
      4.6,
      4.9,
    );
  }
  for (let x = 1.4; x < 8.8; x += 0.9)
    kit.cylinder(b.trim(accent), [x + 0.3, 6.75, 5.1], 0.45, 0.15, { axis: "z", sides: 10 });
  kit.animate(
    "bob",
    [5, 3.6, 4],
    (puppet) => {
      puppet.cylinder(b.trim(accent), [4.6, 3.3, 4], 0.8, 1.4, { sides: 8, top: 0.2 });
      puppet.sphere(b.paper, [4.6, 4.4, 4], 0.5);
      puppet.cylinder(b.dark, [4.6, 5, 4], 0.45, 0.6, { sides: 8, top: 0 });
    },
    { period: 1.6 },
  );
  for (let x = 2; x < 8; x += 1.4) kit.sphere(b.dark, [x, 1.5, 5.05], 0.18);
};

/** A painter's easel, the picture half done. */
const tablet: Draw = (kit, b, { body, accent, light }) => {
  b.ground(kit, [1.2, 3.1, 8.8, 6.4], 0.4);
  for (const x of [2.4, 7.6])
    kit.tube(
      b.wood,
      [
        [x, 0.4, 5.6],
        [5 + (x - 5) * 0.4, 8.8, 4],
      ],
      0.22,
    );
  kit.tube(
    b.wood,
    [
      [5, 0.4, 3.2],
      [5, 8.4, 4.4],
    ],
    0.2,
  );
  kit.box(b.wood, [1.8, 2.2, 4.8], [8.2, 2.6, 5.9]);
  kit.box(b.trim(accent), [2, 2.6, 4.9], [8, 8, 5.3], { bevel: 0.2 });
  kit.box(light, [2.5, 3.1, 5.25], [7.5, 7.5, 5.42], { surface: "glow" });
  kit.slab(
    b.leaf,
    [
      [2.5, 3.1],
      [7.5, 3.1],
      [7.5, 4.3],
      [5.8, 5.6],
      [4.2, 4.1],
      [3.3, 4.8],
      [2.5, 4.2],
    ],
    5.42,
    5.5,
  );
  kit.cylinder(b.wall(body), [6.3, 6.5, 5.45], 0.55, 0.15, { axis: "z" });
  // A palette, and the brush still at work.
  kit.cylinder(b.wood, [8, 0.55, 5.8], 0.75, 0.2, { sides: 14 });
  [accent, light, body].forEach((colour, i) => {
    kit.sphere(colour, [7.6 + i * 0.4, 0.75, 6 - (i % 2) * 0.3], 0.2);
  });
  kit.animate(
    "bob",
    [4, 5.5, 6],
    (brush) => {
      brush.tube(
        b.wood,
        [
          [3.6, 5.6, 5.6],
          [2.2, 4, 6.3],
        ],
        0.12,
      );
      brush.sphere(b.trim(accent), [3.7, 5.7, 5.55], 0.25);
    },
    { period: 1.4 },
  );
};

/** A street lantern, a moth going round it. */
const lightbulb: Draw = (kit, b, { body, accent, light }) => {
  b.ground(kit, [2.4, 1.6, 7.6, 6.4], 0.6);
  kit.cylinder(b.stone, [5, 1, 4], 1.2, 0.8, { sides: 8 });
  kit.cylinder(b.dark, [5, 3.4, 4], 0.35, 4.6, { sides: 10, top: 0.25 });
  for (const y of [1.8, 5.4]) kit.torus(b.wall(body), [5, y, 4], 0.4, 0.16);
  kit.cylinder(b.dark, [5, 5.9, 4], 0.7, 0.3, { sides: 6, top: 1.2 });
  kit.cylinder(light, [5, 6.95, 4], 1.05, 1.8, { sides: 6, surface: "glow", top: 1.3 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    kit.tube(
      b.dark,
      [
        [5 + Math.sin(a) * 1.05, 6.05, 4 + Math.cos(a) * 1.05],
        [5 + Math.sin(a) * 1.3, 7.85, 4 + Math.cos(a) * 1.3],
      ],
      0.1,
    );
  }
  kit.cylinder(b.trim(accent), [5, 8.45, 4], 1.7, 1.1, { sides: 6, top: 0.15 });
  kit.sphere(b.dark, [5, 9.15, 4], 0.25);
  kit.animate(
    "spin",
    [5, 7, 4],
    (moth) => {
      moth.sphere(b.dark, [7.2, 7.2, 4], 0.2);
      for (const side of [-1, 1]) moth.sphere(b.paper, [7.2 + side * 0.25, 7.4, 4], 0.25, { scale: [1, 0.4, 0.7] });
    },
    { period: 3.5 },
  );
  b.tree(kit, 2.6, 0.6, 5.8, 0.6);
};

/** A terrace of tiny houses, each with its two-eyed door: a row of sockets. */
const powerStrip: Draw = (kit, b, { body, accent, light }) => {
  b.ground(kit, [0, 2.3, 10, 5.8], 0.5);
  for (let i = 0; i < 4; i++) {
    const x = 0.3 + i * 2.4;
    const wall = i % 2 ? b.paper : b.wall(body);
    b.walls(kit, wall, [x, 0.5, 2.4], [x + 2.2, 3.4, 5.4]);
    b.roof(kit, b.trim(accent), [x, 2.4, x + 2.2, 5.4], 3.4, 1.4 + (i % 2) * 0.4, wall);
    for (const dx of [0.45, 1.35]) kit.box(b.dark, [x + dx, 1.9, 5.38], [x + dx + 0.4, 2.8, 5.52]);
    kit.cylinder(b.dark, [x + 1.1, 1.15, 5.45], 0.3, 0.12, { axis: "z", sides: 10 });
  }
  lamp(kit, light, [9.8, 1.4, 5.6], 0.3, 1.4);
  kit.tube(
    b.dark,
    [
      [0.3, 0.8, 4],
      [0, 0.7, 5],
      [0.4, 0.6, 5.9],
      [2, 0.55, 6.1],
    ],
    0.18,
  );
};

/** A bandstand, a great horn sounding in it. */
const speaker: Draw = (kit, b, { body, accent, light }) => {
  b.ground(kit, [1, 0.6, 9, 7.4], 0.5);
  kit.cylinder(b.wall(body), [5, 1, 4], 3.4, 1, { sides: 8 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    kit.cylinder(b.wood, [5 + Math.sin(a) * 3, 3.6, 4 + Math.cos(a) * 3], 0.18, 4.2, { sides: 6 });
  }
  kit.cylinder(b.trim(accent), [5, 6.7, 4], 3.8, 2, { sides: 8, top: 0.2 });
  kit.sphere(b.dark, [5, 7.85, 4], 0.3);
  kit.box(b.wood, [3.6, 1.5, 3], [5.6, 2.7, 4.8]);
  kit.cylinder(light, [5.6, 3.6, 4.8], 0.25, 2, { axis: "z", top: 1.5, sides: 12 });
  kit.torus(b.dark, [5.6, 3.6, 5.8], 1.5, 0.14, { axis: "z" });
  kit.tube(
    light,
    [
      [4.6, 2.7, 3.9],
      [4.8, 3.6, 3.7],
      [5.6, 3.6, 3.9],
    ],
    0.28,
  );
  for (const [x, y, period] of [
    [7.6, 4.2, 1.8],
    [8.6, 3.2, 2.4],
  ] as const) {
    kit.animate(
      "slide",
      [x, y, 6.4],
      (note) => {
        note.sphere(b.dark, [x, y, 6.4], 0.32);
        note.tube(
          b.dark,
          [
            [x + 0.28, y, 6.4],
            [x + 0.28, y + 1.1, 6.4],
            [x + 0.75, y + 0.8, 6.4],
          ],
          0.09,
        );
      },
      { period, by: [0.6, 1.8, 0] },
    );
  }
};

/** A dovecote, its birds carrying word round about. */
const accessPoint: Draw = (kit, b, { body, accent, light }) => {
  b.ground(kit, [2, 1.2, 8, 6.8], 0.5);
  kit.cylinder(b.wood, [5, 2.2, 4], 0.45, 3.4, { sides: 8 });
  const wall = b.wall(body);
  b.walls(kit, wall, [3, 3.9, 2.4], [7, 6.6, 5.6]);
  b.roof(kit, b.trim(accent), [3, 2.4, 7, 5.6], 6.6, 1.9, wall);
  for (const [x, y] of [
    [3.8, 4.5],
    [5.6, 4.5],
    [4.7, 5.6],
  ] as const) {
    kit.cylinder(b.dark, [x + 0.3, y + 0.3, 5.62], 0.42, 0.12, { axis: "z" });
    kit.box(b.wood, [x - 0.1, y - 0.25, 5.6], [x + 0.7, y - 0.1, 6.1]);
  }
  lamp(kit, light, [5, 8.9, 4], 0.3, 1.6);
  kit.animate(
    "spin",
    [5, 7, 4],
    (flock) => {
      for (const [dx, dz, y] of [
        [3.6, 0, 7],
        [-3.2, 1.4, 6],
        [0.4, -3.4, 7.8],
      ] as const) {
        flock.sphere(b.paper, [5 + dx, y, 4 + dz], 0.42, { scale: [1.3, 0.9, 1] });
        flock.sphere(b.paper, [5 + dx + 0.45, y + 0.3, 4 + dz], 0.24);
        for (const side of [-1, 1])
          flock.slab(
            b.paper,
            [
              [5 + dx - 0.3, y],
              [5 + dx + 0.2, y],
              [5 + dx - 0.5, y + 0.7],
            ],
            4 + dz + side * 0.45,
            4 + dz + side * 0.45 + 0.1,
          );
      }
    },
    { period: 7 },
  );
};

/** A stable, a rope running from stall to stall. */
const patchPanel: Draw = (kit, b, { body, accent, light }) => {
  b.ground(kit, [0, 1.2, 10, 6.8], 0.5);
  const wall = b.wall(body);
  b.walls(kit, wall, [0.4, 0.5, 2], [9.6, 4, 5]);
  b.roof(kit, b.trim(accent), [0.4, 2, 9.6, 5], 4, 2, wall);
  for (let i = 0; i < 5; i++) {
    const x = 0.8 + i * 1.75;
    kit.box(b.dark, [x, 0.5, 4.95], [x + 1.3, 2.5, 5.08]);
    kit.box(b.wood, [x, 0.5, 5.05], [x + 1.3, 1.4, 5.2]);
    lamp(kit, light, [x + 0.65, 3.2, 5.15], 0.18, 1 + (i % 3) * 0.5);
  }
  for (let i = 0; i < 4; i++) {
    const [from, to] = [1.45 + i * 1.75, 1.45 + (i + 1) * 1.75];
    kit.tube(
      i % 2 ? light : b.trim(accent),
      [
        [from, 1.9, 5.3],
        [(from + to) / 2, 0.9 + (i % 2) * 0.3, 6],
        [to, 1.9, 5.3],
      ],
      0.13,
    );
  }
};

/** A watermill: stored power, ready when the stream stops. */
const ups: Draw = (kit, b, { body, accent, light }) => {
  b.ground(kit, [0.4, 0.8, 9.6, 7.2], 0.5);
  const wall = b.wall(body);
  b.walls(kit, wall, [3.6, 0.5, 1.6], [8.8, 5.6, 5.4]);
  b.roof(kit, b.trim(accent), [3.6, 1.6, 8.8, 5.4], 5.6, 2.4, wall);
  b.door(kit, 6.6, 5.4, 0.5, 1.4, 2.4);
  b.window(kit, "front", 5.4, 4.4, 3.8, 1.3, 1.1, light);
  b.window(kit, "right", 8.8, 2.8, 2.6, 1.4, 1.2, light);
  wheel(kit, b, [2.8, 2.6, 6], 1.9, 8, 6);
  kit.box(light, [0.4, 0.45, 5.2], [5, 0.62, 7.2], { surface: "glow" });
  kit.animate(
    "slide",
    [0.6, 0.65, 6.2],
    (ripple) => {
      for (const x of [0.8, 2.4]) ripple.box(b.paper, [x, 0.6, 6.6], [x + 0.8, 0.68, 6.75]);
    },
    { period: 1.5, by: [1.4, 0, 0] },
  );
};

/** A print shop, sheets coming off the press. */
const printer: Draw = (kit, b, { body, accent, light }) => {
  b.ground(kit, [0.4, 0.6, 9.6, 7.4], 0.5);
  const wall = b.wall(body);
  b.walls(kit, wall, [1, 0.5, 1.2], [7, 4.4, 4.6]);
  b.roof(kit, b.trim(accent), [1, 1.2, 7, 4.6], 4.4, 2.2, wall);
  b.window(kit, "front", 4.6, 1.6, 1.6, 1.5, 1.4, light);
  kit.box(b.dark, [3.8, 1.8, 4.55], [6.4, 2.3, 4.75]);
  kit.box(b.wood, [3.6, 0.5, 4.8], [6.6, 1.4, 6.8]);
  kit.animate(
    "slide",
    [5, 1.6, 4.6],
    (sheet) => {
      sheet.box(b.paper, [4, 1.75, 4.4], [6.2, 1.85, 5.9]);
      for (const z of [4.9, 5.3, 5.7])
        sheet.line([
          [4.3, 1.88, z],
          [5.8, 1.88, z],
        ]);
    },
    { period: 2.4, by: [0, -0.2, 0.9] },
  );
  // Stacks of finished pages and a pot of ink.
  for (let i = 0; i < 5; i++)
    kit.box(b.paper, [7.4 + (i % 2) * 0.12, 0.5 + i * 0.22, 4.8], [9.2 + (i % 2) * 0.12, 0.7 + i * 0.22, 6.4]);
  kit.cylinder(b.dark, [8.3, 1.1, 3.4], 0.6, 1.2, { sides: 10 });
  kit.tube(
    b.paper,
    [
      [8.3, 1.7, 3.4],
      [8.9, 3.2, 3],
    ],
    0.1,
  );
};

/** A belfry whose bell carries for miles. */
const cellTower: Draw = (kit, b, { body, accent, light }) => {
  b.ground(kit, [2.2, 1.4, 7.8, 6.6], 0.6);
  const wall = b.wall(body);
  b.walls(kit, wall, [3.4, 0.6, 2.4], [6.6, 5.4, 5.6]);
  b.door(kit, 4.4, 5.6, 0.6, 1.2, 2);
  b.window(kit, "front", 5.6, 4.5, 3.4, 1, 1.1, light);
  b.window(kit, "right", 6.6, 3.4, 3.4, 1.2, 1.1, light);
  kit.box(b.stone, [3.1, 5.4, 2.1], [6.9, 5.8, 5.9]);
  for (const [x, z] of [
    [3.3, 2.3],
    [6.2, 2.3],
    [3.3, 5.2],
    [6.2, 5.2],
  ] as const)
    kit.box(b.wood, [x, 5.8, z], [x + 0.5, 7.8, z + 0.5]);
  b.roof(kit, b.trim(accent), [3.1, 2.1, 6.9, 5.9], 7.8, 2, wall);
  kit.animate(
    "sweep",
    [5, 7.6, 4],
    (bell) => {
      bell.cylinder(light, [5, 6.8, 4], 0.95, 1.2, { sides: 12, top: 0.45 });
      bell.sphere(b.dark, [5, 6.05, 4], 0.3);
    },
    { period: 1.8 },
  );
  waves(kit, b.trim(accent), [5, 6.8, 4], 2.6);
  b.tree(kit, 8.2, 0.6, 5.8, 0.6);
};

/** An observatory, its great glass searching the sky. */
const satelliteDish: Draw = (kit, b, { body, accent, light }) => {
  b.ground(kit, [1, 0.8, 9, 7.2], 0.5);
  kit.cylinder(b.wall(body), [5, 2.4, 4], 3, 3.8, { sides: 14 });
  kit.torus(b.stone, [5, 4.3, 4], 3.05, 0.25);
  kit.sphere(b.trim(accent), [5, 4.3, 4], 2.8, { scale: [1, 0.85, 1] });
  b.door(kit, 4.35, 6.9, 0.5, 1.3, 2.2);
  b.window(kit, "right", 7.9, 3.4, 2, 1.1, 1.1, light);
  kit.animate(
    "sweep",
    [5, 5.6, 4],
    (scope) => {
      scope.tube(
        b.wood,
        [
          [5, 5.6, 4],
          [5.6, 7.6, 5.8],
        ],
        0.55,
      );
      scope.tube(
        b.dark,
        [
          [5.6, 7.6, 5.8],
          [5.85, 8.4, 6.5],
        ],
        0.72,
      );
      scope.sphere(light, [5.9, 8.55, 6.65], 0.45, { surface: "glow" });
    },
    { period: 6 },
  );
  lamp(kit, light, [1.6, 8, 2], 0.22, 1.3);
  lamp(kit, light, [8.8, 7.2, 1.6], 0.16, 2.1);
};

/** A red call box with a bell on top. */
const deskPhone: Draw = (kit, b, { body, accent, light }) => {
  b.ground(kit, [2, 1.2, 8, 6.8], 0.5);
  const paint = b.trim(accent);
  kit.box(paint, [3, 0.5, 2.4], [6.8, 7.2, 5.6], { bevel: 0.15 });
  for (let row = 0; row < 3; row++) {
    b.window(kit, "front", 5.6, 3.6, 2 + row * 1.5, 2.6, 1.1, light);
    b.window(kit, "right", 6.8, 3, 2 + row * 1.5, 2, 1.1, light);
  }
  kit.box(b.paper, [3.4, 6.5, 5.55], [6.4, 7.05, 5.72]);
  kit.box(paint, [2.8, 7.2, 2.2], [7, 7.7, 5.8]);
  kit.sphere(paint, [4.9, 7.7, 4], 1.7, { scale: [1.1, 0.5, 0.95] });
  kit.animate(
    "sweep",
    [4.9, 8.6, 4],
    (bell) => {
      bell.cylinder(light, [4.9, 9, 4], 0.6, 0.7, { sides: 10, top: 0.15 });
      bell.box(b.dark, [4.3, 8.6, 3.9], [5.5, 8.75, 4.1]);
    },
    { period: 0.6 },
  );
  // The handset, off its hook.
  kit.tube(
    b.dark,
    [
      [7.2, 3.4, 4.4],
      [8, 2.2, 5],
      [8.2, 1.2, 5.8],
      [7.6, 0.9, 6.4],
    ],
    0.09,
  );
  kit.tube(
    b.dark,
    [
      [7.1, 0.9, 6.3],
      [7.6, 0.9, 6.6],
      [8.1, 0.9, 6.4],
    ],
    0.28,
  );
  b.wall(body);
};

/** A beehive, the whole swarm reporting back to it. */
const iotHub: Draw = (kit, b, { body, accent, light }) => {
  b.ground(kit, [1.4, 1, 8.6, 7], 0.5);
  for (const x of [3, 6.6]) kit.box(b.wood, [x, 0.5, 2.8], [x + 0.4, 2, 5.2]);
  kit.box(b.wood, [2.6, 2, 2.4], [7.4, 2.4, 5.6]);
  const straw = b.wall(body);
  [2.2, 2.4, 2.2, 1.75, 1.1].forEach((r, i) => {
    kit.sphere(straw, [5, 2.9 + i * 0.95, 4], r, { scale: [1, 0.55, 1] });
  });
  kit.cylinder(b.dark, [5, 3, 6.05], 0.55, 0.4, { axis: "z" });
  b.roof(kit, b.trim(accent), [3.6, 2.6, 6.4, 5.4], 7.4, 1.2, straw);
  for (const [r, y, period] of [
    [3.4, 4.6, 3],
    [2.8, 6.4, 2.2],
  ] as const) {
    kit.animate(
      "spin",
      [5, y, 4],
      (swarm) => {
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2 + r;
          const at: Point = [5 + Math.sin(a) * r, y + (i % 2) * 0.4, 4 + Math.cos(a) * r];
          swarm.sphere(light, at, 0.3, { scale: [1.2, 1, 1] });
          swarm.sphere(b.dark, [at[0] + 0.28, at[1], at[2]], 0.2);
          swarm.sphere(b.paper, [at[0], at[1] + 0.35, at[2]], 0.24, { scale: [1, 0.35, 0.8] });
        }
      },
      { period },
    );
  }
  for (const [x, z] of [
    [2, 6.2],
    [8, 5.8],
    [8.2, 2],
  ] as const) {
    kit.cylinder(b.leaf, [x, 1, z], 0.08, 1, { sides: 5 });
    kit.sphere(b.trim(accent), [x, 1.6, z], 0.38, { scale: [1, 0.6, 1] });
    kit.sphere(light, [x, 1.75, z], 0.16);
  }
};

/** A carousel going round. */
const gamesConsole: Draw = (kit, b, { body, accent, light }) => {
  b.ground(kit, [0.8, 0.4, 9.2, 7.6], 0.5);
  kit.cylinder(b.wall(body), [5, 0.9, 4], 3.7, 0.8, { sides: 16 });
  kit.cylinder(b.wood, [5, 3.6, 4], 0.45, 4.8, { sides: 10 });
  kit.animate(
    "spin",
    [5, 3, 4],
    (ride) => {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.5;
        const [x, z] = [5 + Math.sin(a) * 2.6, 4 + Math.cos(a) * 2.6];
        ride.cylinder(b.dark, [x, 3.6, z], 0.09, 4.6, { sides: 5 });
        const coat = i % 2 ? b.paper : light;
        ride.sphere(coat, [x, 2.6, z], 0.75, { scale: [1.2, 0.75, 0.75] });
        ride.sphere(coat, [x + 0.8, 3.3, z], 0.38);
        for (const dx of [-0.45, 0.45])
          ride.tube(
            coat,
            [
              [x + dx, 2.4, z],
              [x + dx * 1.4, 1.5, z],
            ],
            0.13,
          );
      }
    },
    { period: 8 },
  );
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    kit.sphere(i % 2 ? light : b.paper, [5 + Math.sin(a) * 3.8, 6, 4 + Math.cos(a) * 3.8], 0.3);
  }
  kit.cylinder(b.trim(accent), [5, 7.3, 4], 4, 2.2, { sides: 12, top: 0.2 });
  kit.sphere(light, [5, 8.6, 4], 0.35);
  kit.box(b.trim(accent), [5, 9, 3.95], [6.2, 9.6, 4.05]);
  kit.cylinder(b.dark, [5, 9.1, 4], 0.07, 1.2, { sides: 5 });
};

/** A mason's yard: a crane laying a little tower, course by course. */
const printer3d: Draw = (kit, b, { body, accent, light }) => {
  b.ground(kit, [0.2, 0.6, 9.8, 7.4], 0.6);
  [0, 1, 2, 3].forEach((course) => {
    const y = 0.6 + course * 0.85;
    const colour = course % 2 ? b.trim(accent) : b.wall(body);
    b.walls(kit, colour, [2.6, y, 2.6], [course === 3 ? 4.6 : 6.4, y + 0.8, 5.8]);
  });
  kit.box(b.wood, [8.2, 0.6, 2], [8.8, 9, 2.6]);
  kit.box(b.wood, [2.6, 8.5, 2.1], [9.4, 9, 2.5]);
  kit.tube(
    b.wood,
    [
      [8.3, 6.8, 2.3],
      [6.6, 8.6, 2.3],
    ],
    0.16,
  );
  kit.animate(
    "bob",
    [4.8, 6, 3.6],
    (load) => {
      load.tube(
        b.dark,
        [
          [4.8, 8.6, 2.3],
          [4.8, 6.4, 3.6],
        ],
        0.05,
      );
      load.box(b.stone, [3.9, 5.4, 2.9], [5.7, 6.3, 4.3]);
    },
    { period: 3 },
  );
  for (let i = 0; i < 3; i++)
    kit.box(b.stone, [7.2 + (i % 2) * 0.3, 0.6 + i * 0.55, 5.4], [9 - (i % 2) * 0.3, 1.1 + i * 0.55, 6.8]);
  lamp(kit, light, [9.4, 8.2, 2.3], 0.35, 1.5);
};

/** A sawmill, the great blade cutting to the line. */
const laserCutter: Draw = (kit, b, { body, accent, light }) => {
  b.ground(kit, [0.2, 0.6, 9.8, 7.4], 0.5);
  const wall = b.wall(body);
  for (const x of [1, 8.4]) for (const z of [1.2, 3.8]) kit.box(b.wood, [x, 0.5, z], [x + 0.6, 5.4, z + 0.6]);
  b.walls(kit, wall, [1, 0.5, 1.2], [9, 4, 1.8]);
  b.roof(kit, b.trim(accent), [1, 1.2, 9, 4.4], 5.4, 1.9, wall);
  kit.box(b.wood, [1.4, 1.6, 4.6], [8.6, 2.1, 6.4]);
  for (const x of [1.8, 7.8]) kit.box(b.wood, [x, 0.5, 4.8], [x + 0.4, 1.6, 6.2]);
  kit.box(b.stone, [1, 2.1, 5], [6.8, 2.7, 6]);
  kit.animate(
    "roll",
    [5.6, 2.8, 6.1],
    (blade) => {
      blade.cylinder(b.paper, [5.6, 2.8, 6.1], 1.3, 0.14, { axis: "z", sides: 14 });
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        blade.sphere(b.dark, [5.6 + Math.cos(a) * 1.35, 2.8 + Math.sin(a) * 1.35, 6.1], 0.17);
      }
      blade.cylinder(light, [5.6, 2.8, 6.2], 0.35, 0.2, { axis: "z" });
    },
    { period: 1 },
  );
  for (const z of [2.6, 3.4]) kit.cylinder(b.wood, [7.4, 0.95, z], 0.45, 3, { axis: "x", sides: 9 });
};

/** A strong keep behind a great padlock. */
const vpn: Draw = (kit, b, { body, accent, light }) => {
  b.ground(kit, [0.8, 1, 9.2, 7], 0.6);
  for (const x of [1.2, 7]) {
    kit.cylinder(b.stone, [x + 0.9, 3.2, 3.6], 1.2, 5.2, { sides: 12 });
    kit.cylinder(b.trim(accent), [x + 0.9, 6.8, 3.6], 1.55, 2.2, { sides: 12, top: 0 });
    b.window(kit, "front", 4.75, x + 0.6, 3.8, 0.6, 1, light);
  }
  kit.box(b.wall(body), [2.8, 0.6, 2.8], [7.2, 5, 4.4]);
  for (let x = 2.9; x < 7; x += 1.1) kit.box(b.wall(body), [x, 5, 2.8], [x + 0.6, 5.6, 4.4]);
  b.door(kit, 3.6, 4.4, 0.6, 2.8, 3.6);
  kit.animate(
    "sweep",
    [5, 3.4, 5.2],
    (lock) => {
      lock.tube(
        b.dark,
        [
          [4.3, 2.8, 5.2],
          [4.3, 3.8, 5.2],
          [5, 4.3, 5.2],
          [5.7, 3.8, 5.2],
          [5.7, 2.8, 5.2],
        ],
        0.24,
      );
      lock.box(light, [3.8, 1.3, 4.8], [6.2, 3, 5.6], { bevel: 0.35 });
      lock.cylinder(b.dark, [5, 2.3, 5.65], 0.28, 0.1, { axis: "z" });
      lock.box(b.dark, [4.9, 1.65, 5.55], [5.1, 2.2, 5.7]);
    },
    { period: 4 },
  );
};

/** A toll house: everything stops here and is sent on. */
const proxy: Draw = (kit, b, { body, accent, light }) => {
  b.ground(kit, [0.2, 0.6, 9.8, 7.4], 0.5);
  const wall = b.wall(body);
  b.walls(kit, wall, [0.8, 0.5, 1.2], [4.6, 4.2, 4.2]);
  b.roof(kit, b.trim(accent), [0.8, 1.2, 4.6, 4.2], 4.2, 2.2, wall);
  b.window(kit, "front", 4.2, 2, 1.6, 1.4, 1.3, light);
  kit.box(b.stone, [0.4, 0.5, 4.8], [9.6, 0.6, 7]);
  kit.box(b.wood, [4.8, 0.5, 4.3], [5.3, 2.4, 4.8]);
  for (let i = 0; i < 6; i++)
    kit.box(i % 2 ? b.paper : b.trim(accent), [5 + i * 0.7, 2, 4.4], [5.7 + i * 0.7, 2.4, 4.7]);
  lamp(kit, light, [5.05, 2.75, 4.55], 0.3, 1.2);
  // Signposts, one each way.
  kit.cylinder(b.wood, [7.2, 3, 2], 0.2, 5, { sides: 6 });
  kit.slab(
    b.paper,
    [
      [5.6, 4.4],
      [8.4, 4.4],
      [8.9, 4.85],
      [8.4, 5.3],
      [5.6, 5.3],
    ],
    1.9,
    2.3,
  );
  kit.slab(
    light,
    [
      [8.8, 3.2],
      [6, 3.2],
      [5.5, 3.65],
      [6, 4.1],
      [8.8, 4.1],
    ],
    1.9,
    2.3,
  );
  kit.animate(
    "slide",
    [1, 0.6, 5.9],
    (cart) => {
      cart.box(b.wood, [0.6, 1.1, 5.4], [2.2, 1.9, 6.6]);
      cart.box(b.paper, [0.85, 1.9, 5.6], [1.95, 2.5, 6.4]);
      for (const x of [0.9, 1.9]) cart.cylinder(b.dark, [x, 1, 6.65], 0.42, 0.16, { axis: "z", sides: 10 });
    },
    { period: 5, by: [7, 0, 0] },
  );
};

/** A railway tunnel through a green hill. */
const tunnel: Draw = (kit, b, { body, accent, light }) => {
  b.ground(kit, [0, 0.4, 10, 7.6], 0.4);
  const arch = (r: number, x: number): [number, number][] =>
    Array.from({ length: 11 }, (_, i) => {
      const a = (i / 10) * Math.PI;
      return [4 - Math.cos(a) * r, 0.4 + Math.sin(a) * r * 1.25 + x * 0];
    });
  // `[z, y]` outlines, run along x: the hill, then a stone mouth at its right.
  kit.slab(b.leaf, arch(3.6, 0), 1, 7.2, { axis: "x" });
  kit.slab(b.stone, arch(3, 0), 7.2, 7.8, { axis: "x" });
  kit.slab(b.dark, arch(2.1, 0), 7.75, 7.95, { axis: "x" });
  kit.slab(
    b.trim(accent),
    [
      [3.4, 3.9],
      [4.6, 3.9],
      [4.8, 4.8],
      [3.2, 4.8],
    ],
    7.8,
    8.1,
    { axis: "x" },
  );
  for (const z of [3.3, 4.7]) kit.box(b.dark, [7.9, 0.4, z - 0.1], [10, 0.6, z + 0.1]);
  for (let x = 8.2; x < 9.8; x += 0.6) kit.box(b.wood, [x, 0.38, 2.8], [x + 0.3, 0.5, 5.2]);
  kit.animate(
    "slide",
    [8, 1.2, 4],
    (train) => {
      train.box(b.trim(accent), [7.9, 0.9, 3.2], [9.2, 2, 4.8]);
      train.box(b.wall(body), [7.9, 2, 3.4], [8.5, 2.8, 4.6]);
      train.cylinder(b.dark, [8.85, 2.4, 4], 0.25, 0.8, { sides: 8 });
      train.sphere(light, [9.25, 1.5, 4], 0.25, { surface: "glow" });
      for (const x of [8.2, 8.9])
        for (const z of [3.2, 4.8]) train.cylinder(b.dark, [x, 0.9, z], 0.34, 0.16, { axis: "z", sides: 10 });
    },
    { period: 4, by: [1.2, 0, 0] },
  );
  b.tree(kit, 2.6, 4.6, 3.2, 0.9);
  b.tree(kit, 5.6, 4.6, 4.6, 0.7);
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

/** By type name, built as `builder` builds. */
export const village = (builder: (theme: Theme) => Builder): Readonly<Record<string, Model>> =>
  designed(DRAWINGS, (draw, kit, paint, theme) => draw(kit, builder(theme), paint));
