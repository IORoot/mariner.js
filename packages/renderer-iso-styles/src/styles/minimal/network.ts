/** Load balancer, firewall, router, switch, gateway, DNS, CDN and cloud. */
import type { Kit, Point } from "../../kit.ts";
import type { Model } from "../../style.ts";
import {
  back,
  block,
  chance,
  DARK,
  fan,
  front,
  glaze,
  left,
  lot,
  LOT,
  mast,
  patch,
  PALE,
  right,
  roof,
  STONE,
  stroke,
  top,
  unit,
  van,
  WHITE,
  windows,
} from "./parts.ts";

/** A flat arrow lying at height `y`, from `from` to `to` (along x or z). */
const arrow = (
  kit: Kit,
  colour: string,
  y: number,
  from: readonly [number, number],
  to: readonly [number, number],
  wide = 0.35,
) => {
  const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
  const length = Math.hypot(dx, dz);
  const at = (along: number, side: number): [number, number] => [
    from[0] + (dx * along - dz * side) / length,
    from[1] + (dz * along + dx * side) / length,
  ];
  const neck = length - wide * 2.4;
  kit.prism(
    colour,
    [
      at(0, wide / 2),
      at(neck, wide / 2),
      at(neck, wide * 1.3),
      at(length, 0),
      at(neck, -wide * 1.3),
      at(neck, -wide / 2),
      at(0, -wide / 2),
    ],
    y,
    y + 0.08,
  );
};

/** A round sorting hall taking one road in and sharing it out to three depots. */
export const loadBalancer: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  lot(kit, width, depth);
  const hub: [number, number] = [5, depth / 2];
  // Roads.
  const road = (points: [number, number][]) => {
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1]!, points[i]!];
      kit.box(
        PALE,
        [Math.min(a[0], b[0]) - 0.6, LOT, Math.min(a[1], b[1]) - 0.6],
        [Math.max(a[0], b[0]) + 0.6, LOT + 0.04, Math.max(a[1], b[1]) + 0.6],
        { edges: false },
      );
    }
  };
  road([[0.9, hub[1]], hub]);
  for (const z of [1.9, hub[1], depth - 1.9]) road([hub, [8, hub[1]], [8, z], [10, z]]);
  for (let x = 0.7; x < 2; x += 0.7)
    kit.box(DARK, [x, LOT + 0.04, hub[1] - 0.08], [x + 0.35, LOT + 0.07, hub[1] + 0.08], { edges: false });
  kit.cylinder(body!, [hub[0], 1.55, hub[1]], 2.9, 2.2, { sides: 40 });
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2;
    const [x, z] = [hub[0] + Math.sin(a) * 2.9, hub[1] + Math.cos(a) * 2.9];
    kit.box(DARK, [x - 0.13, 1, z - 0.13], [x + 0.13, 2, z + 0.13], { edges: false });
  }
  kit.cylinder(accent!, [hub[0], 2.85, hub[1]], 3.1, 0.4, { sides: 40 });
  kit.cylinder(WHITE, [hub[0], 3.15, hub[1]], 2.4, 0.2, { sides: 40 });
  for (const dz of [-1.5, 0, 1.5]) arrow(kit, light!, 3.25, [hub[0] - 1.6, hub[1]], [hub[0] + 1.8, hub[1] + dz], 0.45);
  kit.cylinder(accent!, [hub[0] - 1.5, 3.75, hub[1]], 0.55, height - 3.6, { sides: 16 });
  kit.animate(
    "blink",
    [hub[0] - 1.5, height, hub[1]],
    (tip) => tip.cylinder(light!, [hub[0] - 1.5, height, hub[1]], 0.8, 0.45, { sides: 16 }),
    { period: 2 },
  );
  // Parcels on their way out to the depots.
  kit.animate(
    "slide",
    [0, 0, 0],
    (parcels) => {
      for (const z of [1.9, hub[1], depth - 1.9]) parcels.box(light!, [8, LOT, z - 0.35], [8.7, LOT + 0.55, z + 0.35]);
    },
    { by: [1.3, 0, 0], period: 1.5 },
  );
  for (const z of [0.6, hub[1] - 1.3, depth - 3.2]) {
    block(kit, WHITE, accent!, [10, z, width - 0.6, z + 2.6], LOT, 2.4, { lit: 0 });
    patch(kit, DARK, left(10), z + 0.6, LOT, z + 2, 1.8, 0.1);
    patch(kit, light!, top(2.74), 10.8, z + 0.8, 12.6, z + 1.8, 0.08, true);
  }
};

/** A wall of staggered blocks between two watch towers, with one guarded gate. */
export const firewall: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  lot(kit, width, depth);
  const [z0, z1] = [0.9, depth - 0.9];
  const tall = height - 2.2;
  kit.box(WHITE, [1.8, LOT, z0 + 0.1], [width - 1.8, tall, z1 - 0.1]);
  const high = (tall - LOT) / 6;
  for (let row = 0; row < 6; row++) {
    const y = LOT + row * high;
    for (let x = 1.9 - (row % 2) * 0.7; x < width - 1.9; x += 1.4) {
      const [from, to] = [Math.max(x, 1.9), Math.min(x + 1.28, width - 1.9)];
      if (to - from < 0.25) continue;
      kit.box(chance(row * 7 + x * 3) < 0.12 ? PALE : body!, [from, y + 0.05, z0], [to, y + high - 0.05, z1], {
        bevel: 0,
      });
    }
  }
  kit.box(accent!, [1.8, tall, z0 - 0.15], [width - 1.8, tall + 0.3, z1 + 0.15]);
  for (let x = 2.2; x < width - 2.6; x += 1.3) kit.box(light!, [x, tall + 0.3, z0], [x + 0.65, tall + 0.85, z1]);
  for (const x of [0.4, width - 2]) {
    kit.box(WHITE, [x, LOT, 0.5], [x + 1.6, height - 1, depth - 0.5]);
    glaze(kit, [x, 0.5, x + 1.6, depth - 0.5], 1.2, height - 2.2, { wide: 0.3, high: 0.7 });
    kit.box(accent!, [x - 0.15, height - 1, 0.35], [x + 1.75, height - 0.5, depth - 0.35]);
    kit.hull(light!, [
      [x - 0.15, height - 0.5, 0.35],
      [x + 1.75, height - 0.5, 0.35],
      [x + 1.75, height - 0.5, depth - 0.35],
      [x - 0.15, height - 0.5, depth - 0.35],
      [x + 0.8, height + 0.8, depth / 2],
    ]);
  }
  // The watch lamps.
  kit.animate(
    "blink",
    [width / 2, height + 0.9, depth / 2],
    (lamps) => {
      for (const x of [1.2, width - 1.2])
        lamps.sphere("#e0705f", [x, height + 0.9, depth / 2], 0.35, { surface: "glow" });
    },
    { period: 1.5 },
  );
  // Gate and shield, both sides.
  for (const face of [front(z1), back(z0)]) {
    const mid = width / 2;
    patch(kit, accent!, face, mid - 1.2, LOT, mid + 1.2, 3, 0.14, true);
    patch(kit, DARK, face, mid - 0.85, LOT, mid + 0.85, 2.6, 0.2);
    for (let u = mid - 0.55; u < mid + 0.8; u += 0.45) patch(kit, PALE, face, u, LOT, u + 0.1, 2.6, 0.24);
  }
  const mid = width / 2;
  const shield = (s: number): [number, number][] => [
    [mid - s, 5.9],
    [mid + s, 5.9],
    [mid + s, 4.8],
    [mid, 3.7 + (1 - s) * 0.6],
    [mid - s, 4.8],
  ];
  kit.animate(
    "throb",
    [mid, 4.9, z1 + 0.1],
    (part) => {
      part.slab(WHITE, shield(1.15), z1 - 0.1, z1 + 0.2);
      part.slab(light!, shield(0.8), z1 + 0.2, z1 + 0.3);
    },
    { period: 2.5 },
  );
};

/** A relay station: a low white block with a dish, masts and arrows going both ways. */
export const router: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  lot(kit, width, depth);
  const deck = 3.2;
  block(kit, body!, accent!, [0.7, 0.7, width - 0.7, depth - 0.9], LOT, deck);
  patch(kit, light!, front(depth - 0.9), 4.2, LOT, 5.8, 1.9, 0.14, true);
  patch(kit, DARK, front(depth - 0.9), 4.5, LOT, 5.5, 1.6, 0.2);
  const y = deck + 0.34;
  arrow(kit, light!, y, [8.9, 3.1], [5.6, 3.1]);
  kit.animate(
    "slide",
    [0, y, 0],
    (going) => {
      arrow(going, accent!, y, [5.6, 1.7], [8.3, 1.7]);
      arrow(going, accent!, y, [5.6, 4.3], [8.3, 4.3], 0.25);
    },
    { by: [0.6, 0, 0], period: 1.5 },
  );
  // The tower and its dish.
  kit.cylinder(WHITE, [3, (y + 7) / 2, 2.8], 0.85, 7 - y, { sides: 16, top: 0.6 });
  for (const v of [4.6, 5.8]) kit.cylinder(accent!, [3, v, 2.8], 0.9, 0.25, { sides: 16 });
  kit.cylinder(light!, [3, 7.3, 2.8], 1.3, 0.6, { sides: 20 });
  mast(kit, 3, 2.8, 7.6, height, 2);
  // The dish sweeps round the tower.
  kit.animate(
    "spin",
    [3, 6.4, 2.8],
    (dish) => {
      dish.cylinder(WHITE, [3, 6.4, 3.6], 0.15, 1.3, { axis: "z", sides: 8 });
      dish.cylinder(WHITE, [3, 6.4, 4.4], 0.3, 0.55, { axis: "z", sides: 20, top: 1.15 });
      dish.sphere(accent!, [3, 6.4, 4.75], 0.25);
    },
    { period: 6 },
  );
  mast(kit, 1.4, 1.4, y, 6.4);
};

/** A long low depot with a row of numbered bays, one to each port. */
export const networkSwitch: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  lot(kit, width, depth);
  const [x0, z0, x1, z1] = [0.5, 0.6, width - 0.5, depth - 1.6];
  const eaves = height - 0.6;
  kit.box(body!, [x0, LOT, z0], [x1, eaves, z1]);
  roof(kit, accent!, STONE, [x0, z0, x1, z1], eaves);
  for (const face of [front(z1), back(z0)]) {
    for (let i = 0; i < 8; i++) {
      const u = 1 + i * 1.53;
      patch(kit, accent!, face, u, LOT, u + 1.2, 2.3, 0.08, true);
      patch(kit, DARK, face, u + 0.18, LOT, u + 1.02, 1.95, 0.13);
      if (i % 3 === 1) patch(kit, PALE, face, u + 0.4, 2.55, u + 0.8, 2.85, 0.1);
    }
  }
  for (const first of [0, 2]) {
    kit.animate(
      "blink",
      [width / 2, 2.7, depth / 2],
      (lamps) => {
        for (const face of [front(z1), back(z0)]) {
          for (let i = first; i < 8; i += 3)
            patch(lamps, light!, face, 1.4 + i * 1.53, 2.55, 1.8 + i * 1.53, 2.85, 0.1);
        }
      },
      { period: first ? 2.3 : 1.5 },
    );
  }
  windows(kit, right(x1), z0 + 0.4, 1, z1 - 0.4, eaves - 0.2);
  // Bay markings out front.
  for (let i = 0; i <= 8; i++)
    kit.box(PALE, [0.85 + i * 1.53, LOT, z1 + 0.15], [1 + i * 1.53, LOT + 0.04, depth - 0.4], { edges: false });
  const y = eaves + 0.34;
  arrow(kit, accent!, y, [3, 1.6], [7, 1.6], 0.4);
  arrow(kit, light!, y, [7, 3], [3, 3], 0.4);
  for (const x of [8.3, 10, 11.7]) unit(kit, x, y, 1.6, 1.1, 1.4);
  fan(kit, 10.55, y + 0.52, 2.3, 0.5);
};

/** An arched gatehouse with a yellow roof and a barrier across the way through. */
export const gateway: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  lot(kit, width, depth);
  const [z0, z1] = [0.7, depth - 0.7];
  const spring = 3.6;
  for (const x of [0.6, width - 3]) {
    kit.box(body!, [x, LOT, z0], [x + 2.4, spring, z1]);
    glaze(kit, [x, z0, x + 2.4, z1], 1, spring - 0.2);
  }
  // The arch over the road, as one piece.
  const mid = width / 2;
  const curve: [number, number][] = Array.from({ length: 13 }, (_, i) => [
    mid - Math.cos((i / 12) * Math.PI) * 2,
    spring + Math.sin((i / 12) * Math.PI) * 2,
  ]);
  kit.slab(body!, [[0.6, spring], ...curve, [width - 0.6, spring], [width - 0.6, 6.8], [0.6, 6.8]], z0, z1);
  for (const face of [front(z1), back(z0)]) {
    stroke(
      kit,
      face,
      curve.map(([u, v]): [number, number] => [mid + (u - mid) * 1.18, spring + (v - spring) * 1.18]),
    );
    for (let u = 1; u < width - 1.2; u += 0.85) patch(kit, DARK, face, u, 6.15, u + 0.35, 6.55);
  }
  roof(kit, accent!, STONE, [0.6, z0, width - 0.6, z1], 6.8);
  const peak: [number, number][] = [
    [2.2, 7.1],
    [width - 2.2, 7.1],
    [mid, height - 0.6],
  ];
  kit.slab(light!, peak, z0 + 0.2, z1 - 0.2);
  kit.cylinder(WHITE, [mid, 7.9, z1 - 0.2], 0.55, 0.15, { axis: "z" });
  kit.cylinder(accent!, [mid, 7.9, z1 - 0.1], 0.3, 0.15, { axis: "z" });
  mast(kit, mid, depth / 2, height - 0.7, height + 1, 2);
  // The hand of the clock.
  kit.animate(
    "roll",
    [mid, 7.9, z1],
    (hand) => hand.box(DARK, [mid - 0.07, 7.85, z1 - 0.04], [mid + 0.07, 8.4, z1 + 0.04], { edges: false }),
    { period: 6 },
  );
  // Barrier.
  kit.box(DARK, [2.9, LOT, z1 - 0.1], [3.4, 1.6, z1 + 0.4]);
  for (let i = 0; i < 6; i++)
    kit.box(i % 2 ? WHITE : light!, [3.4 + i * 0.55, 1.25, z1 + 0.05], [3.95 + i * 0.55, 1.5, z1 + 0.25]);
  arrow(kit, accent!, LOT, [mid, depth - 0.2], [mid, 0.3], 0.3);
  kit.animate(
    "blink",
    [3.15, 1.8, z1 + 0.15],
    (lamp) => lamp.sphere(light!, [3.15, 1.8, z1 + 0.15], 0.3, { surface: "glow" }),
    { period: 1.5 },
  );
};

/** A giant signpost of names, each pointing its own way, over an enquiry kiosk. */
export const dns: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  lot(kit, width, depth);
  const mid = width / 2;
  block(kit, WHITE, accent!, [mid - 1.8, 0.4, mid + 1.8, depth - 0.4], LOT, 2.2, { wide: 0.4 });
  kit.cylinder(accent!, [mid, (2.2 + height - 0.4) / 2, depth / 2], 0.32, height - 2.6, { sides: 12 });
  kit.animate(
    "throb",
    [mid, height - 0.1, depth / 2],
    (beacon) => beacon.sphere(light!, [mid, height - 0.1, depth / 2], 0.55),
    { period: 2 },
  );
  const board = (y: number, colour: string, way: 1 | -1, reach: number) => {
    const [near, far] = [mid - way * 0.9, mid + way * reach];
    kit.slab(
      colour,
      [
        [near, y],
        [far - way * 0.9, y],
        [far, y + 0.85],
        [far - way * 0.9, y + 1.7],
        [near, y + 1.7],
      ],
      depth / 2 - 0.5,
      depth / 2 + 0.5,
    );
    const ink = colour === accent ? WHITE : DARK;
    const written = (part: Kit) => {
      for (const [v, long] of [
        [0.45, 2.6],
        [1, 1.7],
      ] as const) {
        const [a, b] = [mid + way * 0.3, mid + way * (0.3 + long)];
        patch(part, ink, front(depth / 2 + 0.5), Math.min(a, b), y + v, Math.max(a, b), y + v + 0.25);
      }
    };
    // Two of the names are being looked up.
    if (y === 5.6 || y === 7.9) kit.animate("blink", [mid, y, depth / 2], written, { period: y === 5.6 ? 1.6 : 2.7 });
    else written(kit);
  };
  board(3.3, body!, 1, 4.4);
  board(5.6, light!, -1, 4.6);
  board(7.9, accent!, 1, 4);
  board(10.1, body!, -1, 3.8);
};

/** A globe on its pedestal, wired to a copy of the depot at every corner. */
export const cdn: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  lot(kit, width, depth);
  const [cx, cz] = [width / 2, depth / 2];
  const r = 3.3;
  const cy = height - r - 0.3;
  for (const x of [0.5, width - 3.5]) {
    for (const z of [0.5, depth - 3.5]) {
      kit.tube(
        accent!,
        [
          [cx, LOT + 0.1, cz],
          [x + 1.5, LOT + 0.1, z + 1.5],
        ],
        0.22,
      );
      block(kit, WHITE, accent!, [x, z, x + 3, z + 3], LOT, 2.3);
    }
  }
  kit.animate(
    "blink",
    [cx, 2.9, cz],
    (caps) => {
      for (const x of [0.5, width - 3.5])
        for (const z of [0.5, depth - 3.5]) caps.box(light!, [x + 0.8, 2.6, z + 0.8], [x + 2.2, 3.2, z + 2.2]);
    },
    { period: 2.4 },
  );
  kit.cylinder(WHITE, [cx, LOT + 0.6, cz], 2.2, 1.2, { sides: 32 });
  kit.cylinder(accent!, [cx, (LOT + 1.2 + cy - r) / 2, cz], 0.7, cy - r - LOT - 1.2 + 0.4, { sides: 16 });
  kit.sphere(body!, [cx, cy, cz], r, { detail: 6, edges: false });
  kit.animate(
    "spin",
    [cx, cy, cz],
    (globe) => {
      // Outline, meridians and parallels.
      const circle = (point: (a: number) => Point) =>
        Array.from({ length: 49 }, (_, i) => point((i / 48) * Math.PI * 2));
      const R = r + 0.04;
      for (let m = 0; m < 4; m++) {
        const turn = (m * Math.PI) / 4;
        globe.line(
          circle((a) => [
            cx + Math.sin(a) * Math.cos(turn) * R,
            cy + Math.cos(a) * R,
            cz + Math.sin(a) * Math.sin(turn) * R,
          ]),
        );
      }
      for (const lift of [-0.6, 0, 0.6])
        globe.line(
          circle((a) => [
            cx + Math.sin(a) * Math.cos(lift) * R,
            cy + Math.sin(lift) * R,
            cz + Math.cos(a) * Math.cos(lift) * R,
          ]),
        );
      for (const [a, b] of [
        [0.5, 0.45],
        [1.4, -0.3],
        [-0.4, -0.5],
        [0.1, 1],
      ] as const) {
        globe.sphere(
          light!,
          [cx + Math.sin(a) * Math.cos(b) * r, cy + Math.sin(b) * r, cz + Math.cos(a) * Math.cos(b) * r],
          0.35,
        );
      }
    },
    { period: 6 },
  );
  kit.torus(light!, [cx, cy, cz], r + 0.55, 0.22);
};

/** A flat white cloud, floating over the lift that sends things up to it. */
export const cloud: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  lot(kit, width, depth);
  const base = height - 6.4;
  /** The arc of a circle from one angle down to another, in degrees. */
  const lobe = (x: number, y: number, r: number, from: number, to: number): [number, number][] =>
    Array.from({ length: 11 }, (_, i) => {
      const a = ((from + ((to - from) * i) / 10) * Math.PI) / 180;
      return [x + Math.cos(a) * r, base + y + Math.sin(a) * r];
    });
  const shape: [number, number][] = [
    [13, base],
    [3, base],
    ...lobe(3, 2, 2, 270, 80),
    ...lobe(6.3, 3.6, 2.7, 165, 45),
    ...lobe(10, 3.4, 2.9, 125, 10),
    ...lobe(13, 2.1, 2.1, 75, -90),
  ];
  kit.animate(
    "bob",
    [8, base, depth / 2],
    (drift) => {
      drift.slab(body!, shape, 1.2, depth - 1.2);
      stroke(drift, front(depth - 1.2), lobe(9.8, 3, 1.9, 140, 40), 0.02);
      stroke(drift, front(depth - 1.2), lobe(3.3, 2, 1.1, 200, 90), 0.02);
      patch(drift, accent!, front(depth - 1.2), 3.5, base + 0.7, 12.5, base + 1.1);
    },
    { period: 5 },
  );
  // The lift shaft and the parcels riding up it.
  block(kit, WHITE, accent!, [5.6, 0.5, 10.4, depth - 0.5], LOT, 1.9, { wide: 0.35 });
  kit.cylinder(accent!, [8, (2.2 + base) / 2, depth / 2], 0.18, base - 2.2, { sides: 8 });
  const rise = (base - 2.6) / 3;
  kit.animate(
    "slide",
    [0, 0, 0],
    (parcels) => {
      for (let i = 0; i < 3; i++) {
        const y = 2.6 + i * rise;
        parcels.box(light!, [7.55, y, depth / 2 - 0.45], [8.45, y + 0.75, depth / 2 + 0.45]);
      }
    },
    { by: [0, rise, 0], period: 2 },
  );
  van(kit, light!, 1.2, LOT, 1.4);
};
