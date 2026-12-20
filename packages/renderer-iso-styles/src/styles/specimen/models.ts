/** The miniature in each type's case. */
import type { Kit, Point } from "../../kit.ts";
import type { Model } from "../../style.ts";
import { chance, loop, PAPER, type Room, specimen, stipple } from "./case.ts";
import { gadgets } from "./gadgets.ts";

/** A line on a front face. */
const on = (kit: Kit, z: number, points: readonly (readonly [number, number])[]) =>
  kit.line(points.map(([x, y]): Point => [x, y, z]));

const server = specimen((kit, { x0, x1, z0, z1, y, top, pale, mid, dark, light, accent }) => {
  const units = 6;
  const step = (top - y) / units;
  kit.box(dark, [x0, y, z0], [x1, top, z1 - 0.3]);
  for (let i = 0; i < units; i++) {
    const v = y + i * step;
    kit.box(pale, [x0 + 0.15, v + 0.14, z1 - 0.3], [x1 - 0.15, v + step - 0.08, z1]);
    for (let k = 0; k < 4; k++)
      kit.box(accent, [x0 + 0.4 + k * 0.36, v + 0.32, z1], [x0 + 0.58 + k * 0.36, v + step - 0.26, z1 + 0.05]);
    for (let z = z0 + 0.4; z < z1 - 0.8; z += 0.4)
      kit.line([
        [x1 + 0.01, v + 0.3, z],
        [x1 + 0.01, v + step - 0.25, z],
      ]);
  }
  for (const [odd, period] of [
    [0, 2.2],
    [1, 1.6],
  ] as const) {
    kit.animate(
      "blink",
      [x1 - 0.55, (y + top) / 2, z1],
      (lamps) => {
        for (let i = odd; i < units; i += 2)
          lamps.sphere(light, [x1 - 0.55, y + i * step + step / 2, z1 + 0.04], 0.22, { surface: "glow" });
      },
      { period },
    );
  }
  for (const x of [x0 + 0.2, x1 - 0.2]) kit.box(mid, [x - 0.12, top, z0 + 0.2], [x + 0.12, top + 0.15, z1 - 0.5]);
});

/** A case within the case: a little machine under its own glass. */
const vm = specimen((kit, { y, top, cx, cz, x0, x1, z0, z1, pale, mid, dark, accent, light }) => {
  // The host's circuitry round about.
  for (let i = 0; i < 16; i++) {
    const [x, z] = [x0 + chance(i) * (x1 - x0 - 0.8), z0 + chance(i + 40) * (z1 - z0 - 0.8)];
    kit.box(
      i % 3 ? mid : pale,
      [x, y, z],
      [x + 0.4 + chance(i + 7), y + 0.2 + chance(i + 9) * 0.5, z + 0.4 + chance(i + 3) * 0.7],
    );
  }
  const r = (x1 - x0) * 0.33;
  const plinth = y + (top - y) * 0.28;
  kit.box(dark, [cx - r, y, cz - r], [cx + r, plinth, cz + r]);
  kit.cylinder("#ffffff", [cx + r * 0.4, (y + plinth) / 2, cz + r + 0.02], 0.3, 0.06, {
    axis: "z",
    sides: 6,
    surface: "glow",
  });
  const t = r * 0.5;
  kit.box(pale, [cx - t, plinth, cz - t], [cx + t, top - 1.4, cz + t]);
  for (let v = plinth + 0.45; v < top - 1.7; v += 0.55)
    kit.box(accent, [cx - t + 0.2, v, cz + t], [cx + t - 0.6, v + 0.22, cz + t + 0.04]);
  kit.animate(
    "blink",
    [cx + t - 0.3, plinth, cz + t],
    (lamps) => {
      for (let v = plinth + 0.45; v < top - 1.7; v += 0.55)
        lamps.sphere(light, [cx + t - 0.3, v + 0.1, cz + t + 0.05], 0.19, { surface: "glow" });
    },
    { period: 1.8 },
  );
  kit.box(accent, [cx - r, plinth, cz - r], [cx + r, top - 0.3, cz + r], { surface: "glass" });
});

/** A shipping container, corrugated, its doors barred. */
const container = specimen((still, room) => {
  still.animate("bob", [room.cx, room.y, room.cz], (kit) => crate(kit, { ...room, y: room.y + 0.3 }), { period: 5 });
});

const crate = (kit: Kit, { x0, x1, z0, z1, y, top, pale, mid, dark, accent, light }: Room) => {
  const lid = top - 0.5;
  kit.box(mid, [x0, y + 0.2, z0], [x1, lid, z1]);
  for (let x = x0 + 0.35; x < x1 - 0.4; x += 0.75) {
    kit.box(pale, [x, y + 0.55, z1], [x + 0.36, lid - 0.35, z1 + 0.14]);
    kit.box(pale, [x, lid, z0 + 0.3], [x + 0.36, lid + 0.14, z1 - 0.3]);
  }
  for (const [x, z] of [
    [x0, z0],
    [x1, z0],
    [x0, z1],
    [x1, z1],
  ] as const)
    kit.box(dark, [x - 0.22, y, z - 0.22], [x + 0.22, lid + 0.15, z + 0.22]);
  for (const v of [y + 0.2, lid - 0.25]) {
    kit.box(dark, [x0, v, z1 - 0.05], [x1, v + 0.25, z1 + 0.18]);
    kit.box(dark, [x1 - 0.05, v, z0], [x1 + 0.18, v + 0.25, z1]);
  }
  kit.line([
    [x1 + 0.02, y + 0.4, (z0 + z1) / 2],
    [x1 + 0.02, lid, (z0 + z1) / 2],
  ]);
  for (const k of [0.18, 0.38, 0.62, 0.82]) {
    const z = z0 + (z1 - z0) * k;
    kit.tube(
      dark,
      [
        [x1 + 0.12, y + 0.4, z],
        [x1 + 0.12, lid - 0.2, z],
      ],
      0.07,
    );
    kit.box(accent, [x1, y + 1.4, z - 0.3], [x1 + 0.25, y + 1.6, z + 0.1]);
  }
  kit.box(light, [x0 + 2.4, lid - 1.6, z1 + 0.1], [x0 + 4.6, lid - 0.8, z1 + 0.2]);
};

/** A great lambda cut from banded rock. */
const lambda = specimen((kit, { x0, x1, y, top, cz, pale, mid, dark, light }) => {
  const [w, h] = [x1 - x0, top - y];
  const glyph = (u: number, v: number): [number, number] => [x0 + u * w, y + v * h];
  const outline = [
    [0, 0],
    [0.27, 0],
    [0.5, 0.5],
    [0.73, 0],
    [1, 0],
    [1, 0.14],
    [0.87, 0.14],
    [0.45, 1],
    [0.1, 1],
    [0.1, 0.86],
    [0.3, 0.86],
    [0.38, 0.7],
  ] as const;
  kit.slab(
    mid,
    outline.map(([u, v]) => glyph(u, v)),
    cz - 0.7,
    cz + 0.7,
  );
  const face = cz + 0.76;
  // Strata up the two legs, each a pale seam on the rock.
  const seam = (from: number, to: number, v: number) =>
    kit.box(pale, [x0 + from * w, y + v * h, face - 0.05], [x0 + to * w, y + v * h + 0.14, face]);
  for (let v = 0.07; v < 0.95; v += 0.09) {
    const right = 0.87 - (Math.max(v, 0.14) - 0.14) * 0.49;
    const left = v < 0.5 ? (v > 0.14 ? right - 0.16 : 0.77) : 0.38 - (v - 0.7) * 0.4;
    seam(left + 0.03, (v > 0.14 ? right : 1) - 0.03, v);
    if (v < 0.45) seam(v * 0.47 + 0.03, v * 0.47 + 0.22, v);
  }
  for (let i = 0; i < 26; i++) {
    const v = 0.05 + chance(i) * 0.9;
    const u = 0.87 - (Math.max(v, 0.14) - 0.14) * 0.49 - 0.03 - chance(i + 5) * 0.12;
    kit.sphere(i % 3 ? dark : pale, [x0 + u * w, y + v * h, face], 0.1, { edges: false, detail: 0 });
  }
  const orb: Point = [x0 + w * 0.22, top - 1.9, cz];
  kit.animate("bob", orb, (held) => held.sphere(light, orb, 0.6), { period: 3 });
});

/** Three drums of strata, each full of small finds. */
const database = specimen((kit, { x0, x1, y, top, cx, cz, pale, mid, dark, light }) => {
  const r = (x1 - x0) / 2;
  const step = (top - y) / 3;
  for (let drum = 0; drum < 3; drum++) {
    const v = y + drum * step;
    kit.cylinder(mid, [cx, v + step * 0.2, cz], r, step * 0.4, { sides: 28 });
    kit.cylinder(dark, [cx, v + step * 0.5, cz], r - 0.02, step * 0.2, { sides: 28, edges: false });
    kit.cylinder(pale, [cx, v + step * 0.71, cz], r, step * 0.22, { sides: 28 });
  }
  kit.animate(
    "spin",
    [cx, y, cz],
    (finds) => {
      for (let drum = 0; drum < 3; drum++) {
        const v = y + drum * step;
        for (let i = 0; i < 18; i++) {
          const a = (i * Math.PI) / 9;
          const at = (dr: number, dv: number, da = 0): Point => [
            cx + Math.sin(a + da) * (r + dr),
            v + dv,
            cz + Math.cos(a + da) * (r + dr),
          ];
          if (i % 3 === drum) finds.sphere(pale, at(0, step * 0.2), 0.2, { edges: false, detail: 0 });
          else finds.line([at(0.03, step * 0.12), at(0.03, step * 0.28, 0.12)]);
        }
      }
    },
    { period: 6 },
  );
  const lid = y + step * 2.82;
  kit.cylinder(pale, [cx, lid + 0.08, cz], r, 0.3, { sides: 28 });
  kit.torus(dark, [cx, lid + 0.25, cz], r * 0.62, 0.07);
  kit.cylinder(light, [cx, lid + 0.3, cz], r * 0.25, 0.12, { sides: 12 });
});

/** A bolt held in the air over a shallow store. */
const cache = specimen((kit, { x0, x1, y, top, cx, cz, pale, mid, dark, accent }) => {
  const r = (x1 - x0) * 0.4;
  for (let i = 0; i < 3; i++) {
    kit.cylinder(i % 2 ? pale : mid, [cx, y + 0.35 + i * 0.7, cz], Math.min(r, 2.3), 0.62, { sides: 30 });
  }
  const low = y + 2.6;
  const h = top - low;
  const bolt = [
    [-0.9, 0],
    [-0.3, 0.42],
    [-1.7, 0.42],
    [0, 1],
    [1.9, 1],
    [0.5, 0.62],
    [1.8, 0.62],
  ] as const;
  const points = bolt.map(([u, v]): [number, number] => [cx + u * 1.35, low + v * h]);
  const face = cz + 0.42;
  kit.animate(
    "bob",
    [cx, low + h / 2, cz],
    (bolted) => {
      bolted.slab(accent, points, cz - 0.4, cz + 0.4);
      for (let v = 0.45; v < 0.98; v += 0.035) {
        const x = cx - 1.6 + (v - 0.42) * 3.7;
        on(bolted, face, [
          [x, low + v * h],
          [x + 0.55, low + v * h + 0.3],
        ]);
      }
    },
    { period: 3 },
  );
  for (let i = 0; i < 30; i++) {
    const at: Point = [
      x0 + chance(i) * (x1 - x0),
      y + 3 + chance(i + 31) * (top - y - 3.4),
      cz + (chance(i + 17) - 0.5) * 2.5,
    ];
    kit.sphere(i % 4 ? dark : pale, at, 0.07 + chance(i + 2) * 0.1, { edges: false, detail: 0 });
  }
});

/** A pail of collected odds and ends. */
const bucket = specimen((kit, { y, top, cx, cz, x0, x1, pale, mid, dark, accent, light }) => {
  const r = (x1 - x0) / 2 - 0.3;
  const rim = y + (top - y) * 0.58;
  kit.cylinder(mid, [cx, (y + rim) / 2, cz], r * 0.68, rim - y, { top: r, sides: 26 });
  for (const t of [0.12, 0.5, 0.96]) kit.torus(dark, [cx, y + (rim - y) * t, cz], r * (0.68 + 0.32 * t) + 0.05, 0.14);
  for (let i = -4; i <= 5; i++) {
    const a = 0.75 + i * 0.3;
    kit.line([
      [cx + Math.sin(a) * r * 0.7, y + 0.1, cz + Math.cos(a) * r * 0.7],
      [cx + Math.sin(a) * r * 1.01, rim, cz + Math.cos(a) * r * 1.01],
    ]);
  }
  // Stirred slowly round.
  kit.animate(
    "spin",
    [cx, rim, cz],
    (stirred) => {
      for (let i = 0; i < 22; i++) {
        const [a, d] = [i * 2.4, Math.sqrt(i / 22) * r * 0.85];
        const at: Point = [cx + Math.sin(a) * d, rim + 0.2 + (1 - d / r) * 1.4 * chance(i), cz + Math.cos(a) * d];
        const paint = [pale, dark, mid, light, accent][i % 5]!;
        if (i % 3) stirred.sphere(paint, at, 0.4 + chance(i + 8) * 0.3, { detail: 1, scale: [1, 0.8, 1] });
        else stirred.box(paint, [at[0] - 0.45, at[1] - 0.3, at[2] - 0.45], [at[0] + 0.45, at[1] + 0.55, at[2] + 0.45]);
      }
    },
    { period: 6 },
  );
  const arc = Array.from(
    { length: 9 },
    (_, i): Point => [cx - Math.cos((i * Math.PI) / 8) * r, rim + Math.sin((i * Math.PI) / 8) * (top - rim - 0.2), cz],
  );
  kit.tube(dark, arc, 0.14);
});

/** Letters in line along a track. */
const queue = specimen((kit, { x0, x1, z0, z1, y, top, cz, pale, mid, dark, light }) => {
  for (let x = x0 + 0.2; x < x1; x += 0.8) kit.box(mid, [x, y, z0], [x + 0.3, y + 0.15, z1]);
  for (const z of [cz - 0.7, cz + 0.7]) kit.box(dark, [x0, y + 0.15, z - 0.1], [x1, y + 0.35, z + 0.1]);
  const step = (x1 - x0) / 4;
  // Each moves up a place, over and over.
  kit.animate(
    "slide",
    [0, 0, 0],
    (letters) => {
      for (let i = 0; i < 3; i++) {
        const x = x0 + i * step + 0.3;
        const [low, high, face] = [y + 0.7, Math.min(top - 0.5, y + 2.6), cz + 0.55];
        letters.box(dark, [x + 0.2, y + 0.35, cz - 0.55], [x + step - 0.8, low, cz + 0.45]);
        letters.box(pale, [x, low, cz - 0.1], [x + step - 0.6, high, face - 0.05]);
        on(letters, face, [
          [x, high],
          [x + (step - 0.6) / 2, (low + high) / 2],
          [x + step - 0.6, high],
        ]);
        on(letters, face, [
          [x, low],
          [x + (step - 0.6) * 0.35, (low + high) / 2 - 0.15],
        ]);
        on(letters, face, [
          [x + step - 0.6, low],
          [x + (step - 0.6) * 0.65, (low + high) / 2 - 0.15],
        ]);
      }
    },
    { period: 3, by: [step, 0, 0] },
  );
});

/** A bare tree, one trunk parting into three branches, each bearing a machine. */
const loadBalancer = specimen((kit, { x0, x1, y, top, cz, z0, z1, pale, mid, dark, light }) => {
  const fork: Point = [x0 + 3.6, y + 1.3, cz];
  kit.cylinder(mid, [x0 + 1, y + 0.3, cz], 1.1, 0.6, { top: 0.55, sides: 10 });
  kit.tube(dark, [[x0 + 1, y + 0.4, cz], [x0 + 1.5, y + 1.3, cz], fork], 0.5);
  for (const [i, z] of [z0 + 0.9, cz, z1 - 0.9].entries()) {
    const end: Point = [x1 - 1.3, top - 1.9 - (i === 1 ? 0 : 0.5), z];
    kit.tube(dark, [fork, [fork[0] + 2, fork[1] + 0.9, (cz + z) / 2], [end[0] - 1.5, end[1], end[2]], end], 0.26);
    for (const [dx, dy, dz] of [
      [-3, 0.9, 0.3],
      [-1.8, 1.2, -0.3],
    ] as const)
      kit.tube(
        dark,
        [
          [end[0] + dx, end[1] - 0.4, end[2]],
          [end[0] + dx + 0.5, end[1] + dy - 0.4, end[2] + dz],
        ],
        0.1,
      );
    kit.box(pale, [end[0] - 0.2, end[1] - 0.8, end[2] - 0.9], [end[0] + 1.3, end[1] + 0.8, end[2] + 0.9]);
    for (const v of [-0.3, 0.2])
      kit.line([
        [end[0] - 0.05, end[1] + v, end[2] + 0.92],
        [end[0] + 0.9, end[1] + v, end[2] + 0.92],
      ]);
    kit.animate(
      "blink",
      end,
      (lamp) => lamp.sphere(light, [end[0] + 1.33, end[1] + 0.4, end[2] + 0.4], 0.28, { surface: "glow" }),
      { period: 1.5 + i * 0.5 },
    );
  }
  kit.animate("throb", fork, (knot) => knot.sphere(light, fork, 0.65), { period: 2 });
});

/** A wall of coursed bricks with fire rising behind it. */
const firewall = specimen((kit, { x0, x1, y, top, cz, pale, mid, dark, accent, light }) => {
  const high = 0.75;
  const rows = Math.floor(((top - y) * 0.64) / high);
  for (let row = 0; row < rows; row++) {
    for (let x = x0 - (row % 2) * 0.7, i = 0; x < x1 - 0.1; x += 1.4, i++) {
      const [a, b] = [Math.max(x, x0), Math.min(x + 1.3, x1)];
      if (b - a > 0.2)
        kit.box(
          [mid, pale, mid, dark][(i * 3 + row) % 4]!,
          [a, y + row * high, cz],
          [b, y + row * high + high - 0.1, cz + 0.8],
        );
    }
  }
  const wall = y + rows * high;
  // Every other flame flickers together.
  for (const [odd, period] of [
    [0, 1.5],
    [1, 2.1],
  ] as const) {
    kit.animate(
      "throb",
      [(x0 + x1) / 2, wall - 1, cz - 0.4],
      (fire) => {
        for (let i = odd; i < 6; i += 2) {
          const x = x0 + 0.8 + (i * (x1 - x0 - 1.6)) / 5;
          const h = (top - wall + 1) * (i % 2 ? 0.92 : 0.7);
          const flame = (paint: string, k: number, z: number) =>
            fire.slab(
              paint,
              [
                [x - 0.7 * k, wall - 1],
                [x + 0.7 * k, wall - 1],
                [x + 0.75 * k, wall - 1 + h * k * 0.45],
                [x + 0.15, wall - 1 + h * k],
                [x + 0.05 * k, wall - 1 + h * k * 0.6],
                [x - 0.65 * k, wall - 1 + h * k * 0.5],
              ],
              z,
              z + 0.25,
            );
          flame(accent, 1, cz - 0.6);
          flame(light, 0.55, cz - 0.34);
        }
      },
      { period },
    );
  }
});

/** A round-shouldered box with two aerials and crossed arrows on its lid. */
const router = specimen((kit, { x0, x1, z0, z1, y, top, cx, cz, pale, mid, dark, light }) => {
  const lid = y + (top - y) * 0.38;
  const r = Math.min(x1 - x0, z1 - z0) / 2;
  kit.cylinder(mid, [cx, (y + lid) / 2, cz], r, lid - y, { sides: 32 });
  kit.cylinder(pale, [cx, lid + 0.1, cz], r - 0.15, 0.2, { sides: 32 });
  for (let i = -6; i <= 8; i++) {
    const a = 0.75 + i * 0.16;
    kit.line([
      [cx + Math.sin(a) * r, y + 0.4, cz + Math.cos(a) * r],
      [cx + Math.sin(a) * r, lid - 0.5, cz + Math.cos(a) * r],
    ]);
  }
  const v = lid + 0.28;
  // Two arrows in, two out.
  kit.animate(
    "spin",
    [cx, v, cz],
    (arrows) => {
      for (const [dx, dz, out] of [
        [1, 0, 1],
        [-1, 0, 1],
        [0, 1, -1],
        [0, -1, -1],
      ] as const) {
        const at = (along: number, across: number): [number, number] => [
          cx + dx * along - dz * across,
          cz + dz * along + dx * across,
        ];
        const [tail, tip] = out > 0 ? [0.35, r * 0.85] : [r * 0.85, 0.35];
        const neck = tip - out * 0.8;
        arrows.prism(
          dark,
          [
            at(tail, 0.18),
            at(neck, 0.18),
            at(neck, 0.55),
            at(tip, 0),
            at(neck, -0.55),
            at(neck, -0.18),
            at(tail, -0.18),
          ],
          v - 0.1,
          v + 0.1,
        );
      }
    },
    { period: 6 },
  );
  for (const x of [cx - r * 0.75, cx + r * 0.2]) {
    const z = cz - r * (x < cx ? 0.3 : 0.75);
    kit.tube(
      dark,
      [
        [x, lid, z],
        [x, top - 0.3, z],
      ],
      0.14,
    );
    kit.animate("blink", [x, top - 0.2, z], (tip) => tip.sphere(light, [x, top - 0.2, z], 0.36), {
      period: x < cx ? 1.6 : 2.2,
    });
  }
});

/** A chassis with a row of ports and a tangle of leads looping from them. */
const networkSwitch = specimen((kit, { x0, x1, z0, z1, y, top, pale, mid, dark, accent, light }) => {
  const lid = y + (top - y) * 0.55;
  const face = z0 + (z1 - z0) * 0.55;
  kit.box(mid, [x0, y, z0], [x1, lid, face]);
  kit.box(pale, [x0 + 0.2, lid, z0 + 0.2], [x1 - 0.2, lid + 0.15, face - 0.2]);
  for (let x = x0 + 0.4; x < x1 - 0.4; x += 0.5)
    kit.line([
      [x, lid + 0.17, z0 + 0.4],
      [x, lid + 0.17, face - 0.7],
    ]);
  const step = (x1 - x0) / 8;
  for (let i = 0; i < 8; i++) {
    const x = x0 + i * step + 0.2;
    kit.box(dark, [x, y + 0.35, face], [x + step - 0.4, lid - 0.4, face + 0.1]);
  }
  for (const [odd, period] of [
    [0, 1.5],
    [1, 2.3],
  ] as const) {
    kit.animate(
      "blink",
      [(x0 + x1) / 2, lid, face],
      (lamps) => {
        for (let i = odd; i < 8; i += 2)
          lamps.sphere(i % 3 ? light : accent, [x0 + i * step + step / 2, lid - 0.18, face + 0.05], 0.18, {
            surface: "glow",
          });
      },
      { period },
    );
  }
  for (const [from, to] of [
    [0, 3],
    [2, 5],
    [4, 7],
  ] as const) {
    const [a, b] = [x0 + (from + 0.5) * step, x0 + (to + 0.5) * step];
    kit.tube(
      from === 2 ? accent : dark,
      [
        [a, y + 0.8, face],
        [a, y + 0.7, face + 0.9],
        [(a + b) / 2, y + 0.2, z1],
        [b, y + 0.7, face + 0.9],
        [b, y + 0.8, face],
      ],
      0.13,
    );
  }
});

/** A stone arch with a way through. */
const gateway = specimen((kit, { x0, x1, y, top, cx, cz, z1, pale, mid, dark, light }) => {
  const r = (x1 - x0) / 2 - 0.4;
  const spring = top - r - 0.1;
  for (const side of [-1, 1]) {
    const x = cx + side * (r - 0.45);
    for (let v = y, i = 0; v < spring - 0.05; v += 0.7, i++)
      kit.box(i % 2 ? pale : mid, [x - 0.55, v, cz - 0.7], [x + 0.55, Math.min(v + 0.7, spring), cz + 0.7]);
  }
  for (let i = 0; i < 9; i++) {
    const at = (a: number, d: number): [number, number] => [cx - Math.cos(a) * d, spring + Math.sin(a) * d];
    const [a, b] = [(i * Math.PI) / 9, ((i + 1) * Math.PI) / 9];
    kit.slab(
      i === 4 ? dark : i % 2 ? mid : pale,
      [at(a, r - 1), at(a, r + 0.1), at(b, r + 0.1), at(b, r - 1)],
      cz - 0.7,
      cz + 0.7,
    );
  }
  // The arrow passing through.
  const v = y + (spring - y) * 0.75;
  kit.animate(
    "slide",
    [0, 0, 0],
    (arrow) => {
      arrow.box(light, [cx - 0.22, v - 0.2, cz - 1.6], [cx + 0.22, v + 0.2, z1 - 1.3]);
      arrow.cylinder(light, [cx, v, z1 - 0.85], 0.65, 1, { axis: "z", sides: 4, top: 0 });
    },
    { period: 2.5, by: [0, 0, 1.1] },
  );
  for (const z of [cz + 1.1, cz - 1.1])
    kit.line([
      [cx - 0.9, y + 0.02, z],
      [cx + 0.9, y + 0.02, z],
    ]);
});

/** A fingerpost: names pointing the way. */
const dns = specimen((kit, { x0, x1, y, top, cx, cz, pale, mid, dark, light }) => {
  kit.cylinder(mid, [cx, y + 0.3, cz], 1, 0.6, { top: 0.6, sides: 8 });
  kit.cylinder(dark, [cx, (y + top) / 2 - 0.2, cz], 0.26, top - y - 0.4, { sides: 8 });
  kit.animate("blink", [cx, top - 0.3, cz], (orb) => orb.sphere(light, [cx, top - 0.3, cz], 0.5), { period: 2 });
  [1, -1, 1, -1].forEach((way, i) => {
    const v = top - 2.1 - i * 1.6;
    if (v < y + 0.8) return;
    const tip = way > 0 ? x1 : x0;
    const tail = cx - way * 0.6;
    const z = cz + 0.3;
    kit.slab(
      i % 2 ? mid : pale,
      [
        [tail, v],
        [tip - way * 0.8, v],
        [tip, v + 0.55],
        [tip - way * 0.8, v + 1.1],
        [tail, v + 1.1],
      ],
      z - 0.2,
      z + 0.12,
    );
    for (const [dv, k] of [
      [0.72, 0.75],
      [0.38, 0.5],
    ] as const)
      on(kit, z + 0.14, [
        [tail + way * 0.5, v + dv],
        [tail + (tip - tail) * k, v + dv],
      ]);
  });
});

/** A globe ringed by the places it is copied to. */
const cdn = specimen((kit, { x0, x1, y, top, cx, cz, pale, mid, dark, accent, light }) => {
  const r = (x1 - x0) * 0.27;
  const v = y + (top - y) * 0.55;
  kit.cylinder(dark, [cx, y + 0.25, cz], r * 0.7, 0.5, { top: r * 0.35, sides: 16 });
  kit.cylinder(dark, [cx, (y + v - r) / 2 + 0.2, cz], 0.22, v - r - y, { sides: 8 });
  kit.sphere(pale, [cx, v, cz], r, { detail: 4, edges: false });
  const ring = (at: (a: number) => Point) => kit.line(Array.from({ length: 33 }, (_, i) => at((i * Math.PI) / 16)));
  const s = r * 1.01;
  for (const lat of [-0.8, -0.4, 0, 0.4, 0.8])
    ring((a) => [cx + Math.sin(a) * Math.cos(lat) * s, v + Math.sin(lat) * s, cz + Math.cos(a) * Math.cos(lat) * s]);
  for (const lon of [0.2, 1, 1.8, 2.6])
    ring((a) => [cx + Math.sin(lon) * Math.cos(a) * s, v + Math.sin(a) * s, cz + Math.cos(lon) * Math.cos(a) * s]);
  // Lands.
  // The lands and the places turn with the globe.
  kit.animate(
    "spin",
    [cx, v, cz],
    (turning) => {
      for (const [a, lat, size] of [
        [0.6, 0.35, 0.45],
        [0.9, 0.05, 0.35],
        [1.9, -0.4, 0.3],
        [-1.1, -0.1, 0.35],
        [3.4, 0.2, 0.4],
      ] as const) {
        turning.sphere(
          mid,
          [
            cx + Math.sin(a) * Math.cos(lat) * r * 0.83,
            v + Math.sin(lat) * r * 0.83,
            cz + Math.cos(a) * Math.cos(lat) * r * 0.83,
          ],
          r * size,
          { detail: 1, edges: false },
        );
      }
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.3;
        const at: Point = [cx + Math.sin(a) * r * 1.55, v + Math.cos(a * 2) * 0.9, cz + Math.cos(a) * r * 1.55];
        turning.tube(dark, [[cx + Math.sin(a) * r, v, cz + Math.cos(a) * r], at], 0.07);
        turning.box(
          i % 2 ? accent : light,
          [at[0] - 0.5, at[1] - 0.5, at[2] - 0.5],
          [at[0] + 0.5, at[1] + 0.5, at[2] + 0.5],
        );
      }
    },
    { period: 6 },
  );
});

/** A cloud afloat in its case, raining figures. */
const cloud = specimen((kit, { x0, x1, y, top, cx, cz, pale, mid, dark, light }) => {
  const v = y + (top - y) * 0.6;
  const puffs = [
    [-5, 0, 1.3],
    [-3.2, 0.8, 1.6],
    [-0.8, 1.5, 1.7],
    [1.8, 1, 1.9],
    [4.1, 0.3, 1.6],
    [5.6, -0.2, 0.95],
    [-2, -0.1, 1.5],
    [0.7, -0.1, 1.7],
    [3, -0.2, 1.4],
  ] as const;
  kit.animate(
    "bob",
    [cx, v, cz],
    (afloat) => {
      puffs.forEach(([dx, dy, r], i) => {
        const at: Point = [cx + dx, v + dy, cz + (i % 2) * 0.2 - 0.1];
        afloat.sphere(pale, at, r, { detail: 3, edges: false, scale: [1, 1, 0.75] });
        // Curls pencilled on each puff.
        afloat.line(
          Array.from({ length: 9 }, (_, k): Point => {
            const a = 3.5 + k * 0.28;
            return [at[0] + Math.cos(a) * r * 0.65, at[1] + Math.sin(a) * r * 0.65, at[2] + r * 0.62];
          }),
        );
      });
    },
    { period: 5 },
  );
  kit.animate(
    "slide",
    [0, 0, 0],
    (rain) => {
      for (let x = x0 + 0.8; x < x1 - 0.5; x += 1.1) {
        const low = y + 1 + chance(x) * 0.8;
        rain.tube(
          mid,
          [
            [x, low + 0.9, cz],
            [x - 0.25, low + 0.2, cz],
          ],
          0.07,
        );
        rain.sphere(chance(x + 3) > 0.6 ? light : dark, [x - 0.28, low, cz], 0.18, { detail: 1 });
      }
    },
    { period: 1.8, by: [-0.25, -0.8, 0] },
  );
});

/** A portrait bust on its stand. */
const user = specimen((still, room) => {
  const { y, top, cx, cz, dark } = room;
  still.cylinder(dark, [cx, y + (top - y) * 0.07, cz], 1.7, (top - y) * 0.14, { top: 1.3, sides: 16 });
  // Turning on its stand.
  still.animate("spin", [cx, y, cz], (kit) => bust(kit, room), { period: 6 });
});

const bust = (kit: Kit, { y, top, cx, cz, z1, pale, mid, dark, accent, light }: Room) => {
  const h = top - y;
  const neck = y + h * 0.56;
  kit.lathe(
    accent,
    [cx, y + h * 0.14, cz],
    [
      [0, 0],
      [1.6, 0],
      [3.1, h * 0.13],
      [2.8, h * 0.27],
      [1, h * 0.4],
      [0, h * 0.4],
    ],
    { sides: 30 },
  );
  kit.cylinder(pale, [cx, neck + 0.2, cz], 0.7, 1.2);
  const head: Point = [cx, neck + 2, cz];
  kit.sphere(pale, head, 1.6, { detail: 4, edges: false, scale: [1, 1.12, 1] });
  kit.sphere(dark, [cx - 0.15, head[1] + 0.45, cz - 0.3], 1.7, { detail: 3, edges: false, scale: [1.05, 1, 1] });
  // Collar and buttons.
  const front = cz + 2.75;
  on(kit, front, [
    [cx - 1, neck - 0.3],
    [cx, y + h * 0.34],
    [cx + 1, neck - 0.3],
  ]);
  for (const k of [0.29, 0.23]) kit.sphere(light, [cx, y + h * k, Math.min(z1, front + 0.1)], 0.18);
  kit.line([
    [cx - 0.4, neck + 1.5, cz + 1.62],
    [cx + 0.35, neck + 1.5, cz + 1.62],
  ]);
  for (const x of [-0.55, 0.55]) kit.sphere(mid, [cx + x, neck + 2.3, cz + 1.52], 0.14, { edges: false });
};

/** A screen full of panels, its keyboard in front. */
const client = specimen((kit, { x0, x1, z0, z1, y, top, cx, pale, mid, dark, accent, light }) => {
  const back = z0 + 1.6;
  kit.box(mid, [cx - 1.3, y, back - 1], [cx + 1.3, y + 0.25, back + 0.8]);
  kit.box(dark, [cx - 0.35, y, back - 0.5], [cx + 0.35, y + 2, back - 0.1]);
  const [low, high] = [y + 1.5, top - 0.2];
  kit.box(dark, [x0, low, back - 0.1], [x1, high, back + 0.35]);
  const f = back + 0.4;
  kit.box(pale, [x0 + 0.35, low + 0.4, back + 0.3], [x1 - 0.35, high - 0.35, f]);
  kit.box(accent, [x0 + 0.35, high - 0.95, f], [x1 - 0.35, high - 0.35, f + 0.04]);
  kit.animate(
    "blink",
    [x0 + 2, low + 2, f],
    (panel) => panel.box(light, [x0 + 0.8, low + 0.9, f], [x0 + 3.2, high - 1.4, f + 0.04]),
    { period: 3 },
  );
  // The log scrolls.
  kit.animate(
    "slide",
    [0, 0, 0],
    (log) => {
      for (let i = 0; low + 0.8 + i * 0.55 < high - 1.8; i++)
        on(log, f + 0.06, [
          [x0 + 3.8, low + 0.8 + i * 0.55],
          [x1 - 0.9 - chance(i) * 1.8, low + 0.8 + i * 0.55],
        ]);
    },
    { period: 1.5, by: [0, 0.55, 0] },
  );
  kit.box(mid, [x0 + 0.5, y, z1 - 2], [x1 - 1.8, y + 0.3, z1 - 0.2]);
  for (let x = x0 + 0.7; x < x1 - 2.5; x += 0.65)
    for (let z = z1 - 1.8; z < z1 - 0.6; z += 0.55) kit.box(pale, [x, y + 0.3, z], [x + 0.45, y + 0.45, z + 0.35]);
  kit.sphere(pale, [x1 - 0.8, y + 0.25, z1 - 1], 0.5, { scale: [1, 0.6, 1.4] });
});

/** An open laptop. */
const laptop = specimen((kit, { x0, x1, z0, z1, y, top, cx, pale, mid, dark, accent, light }) => {
  const hinge = z0 + 1.2;
  const lip = y + 0.55;
  kit.box(mid, [x0, y, hinge - 0.2], [x1, lip, z1]);
  for (let x = x0 + 0.45; x < x1 - 0.8; x += 0.7)
    for (let z = hinge + 0.4; z < z1 - 2; z += 0.6) kit.box(dark, [x, lip, z], [x + 0.5, lip + 0.1, z + 0.4]);
  loop(kit, cx - 1.1, z1 - 1.6, cx + 1.1, z1 - 0.35, lip + 0.02);
  // The lid leans back.
  const lean = (x: number, t: number, out = 0): Point => [x, lip + t * (top - lip), hinge - t * 0.9 + out];
  const slab = (colour: string, a: number, b: number, t0: number, t1: number, from: number, to: number) =>
    kit.hull(
      colour,
      [a, b].flatMap((x) => [t0, t1].flatMap((t) => [lean(x, t, from), lean(x, t, to)])),
    );
  slab(dark, x0, x1, 0, 1, -0.3, 0);
  slab(pale, x0 + 0.35, x1 - 0.35, 0.09, 0.92, 0, 0.06);
  slab(accent, x0 + 0.35, x1 - 0.35, 0.8, 0.92, 0.06, 0.1);
  // Lines climbing the screen.
  kit.animate(
    "slide",
    [0, 0, 0],
    (still) => {
      for (let i = 1; i < 4; i++) {
        const [a, b] = [x0 + 1 + (i % 2) * 0.5, x0 + 2.4 + chance(i + 2) * 3.5];
        const [t0, t1] = [0.62 - i * 0.14, 0.69 - i * 0.14];
        still.hull(
          i === 1 ? light : mid,
          [a, b].flatMap((x) => [t0, t1].flatMap((t) => [lean(x, t, 0.06), lean(x, t, 0.12)])),
        );
      }
    },
    { period: 2, by: [0, 0.14 * (top - lip), -0.14 * 0.9] },
  );
});

/** A phone stood on end. */
const phone = specimen((kit, { x0, x1, y, top, cx, cz, pale, mid, dark, accent, light }) => {
  const [a, b] = [x0 - 0.05, x1 + 0.05];
  kit.box(mid, [a, y, cz - 0.6], [b, y + 0.35, cz + 0.6]);
  kit.box(dark, [a, y + 0.35, cz - 0.3], [b, top, cz + 0.2], { bevel: 0.2 });
  const f = cz + 0.26;
  kit.box(pale, [a + 0.3, y + 1.15, cz + 0.15], [b - 0.3, top - 0.8, f]);
  const side = (b - a - 1.2) / 3;
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 3; i++) {
      const [x, v] = [a + 0.45 + i * (side + 0.15), top - 2 - row * (side + 0.4)];
      if (v > y + 1.2 && (i + row * 2) % 4 !== 1)
        kit.box([mid, accent, light, dark][(i + row * 2) % 4]!, [x, v, f], [x + side, v + side, f + 0.06]);
    }
  }
  // The apps with something to say.
  kit.animate(
    "blink",
    [cx, top - 3, f],
    (waiting) => {
      for (let row = 0; row < 4; row++) {
        for (let i = 0; i < 3; i++) {
          const [x, v] = [a + 0.45 + i * (side + 0.15), top - 2 - row * (side + 0.4)];
          if (v > y + 1.2 && (i + row * 2) % 4 === 1) waiting.box(accent, [x, v, f], [x + side, v + side, f + 0.06]);
        }
      }
    },
    { period: 2 },
  );
  kit.box(PAPER, [cx - 0.5, top - 0.5, cz + 0.2], [cx + 0.5, top - 0.35, f]);
  kit.cylinder(pale, [cx, y + 0.75, f], 0.28, 0.08, { axis: "z" });
});

export const models: Readonly<Record<string, Model>> = {
  server,
  vm,
  container,
  function: lambda,
  database,
  cache,
  bucket,
  queue,
  "load-balancer": loadBalancer,
  firewall,
  router,
  switch: networkSwitch,
  gateway,
  dns,
  cdn,
  cloud,
  user,
  client,
  laptop,
  phone,
  ...gadgets,
};
