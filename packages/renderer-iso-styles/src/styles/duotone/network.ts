/** Load balancer, firewall, router, switch, gateway, DNS, CDN and cloud. */
import type { Kit } from "../../kit.ts";
import { mix } from "../../mix.ts";
import type { Model } from "../../style.ts";
import { beacon, belt, crate, ladder, plinth, rail, rod, stripes, truss } from "./parts.ts";

/** One belt in, a turning diverter, three belts out. */
export const loadBalancer: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  plinth(kit, body!, 0.2, 0.2, width - 0.2, depth - 0.2, 0.5);
  const [x, y] = [width / 2, 1.8];
  const deck = (x0: number, z0: number, x1: number, z1: number) => {
    kit.box(body!, [x0 + 0.3, 0.5, z0 + 0.3], [x1 - 0.3, y - 0.3, z1 - 0.3]);
    kit.box(accent!, [x0, y - 0.3, z0], [x1, y, z1]);
    for (let z = z0 + 0.4; z < z1 - 0.2; z += 0.7)
      kit.box(mix(accent!, body!, 0.35), [x0 + 0.35, y, z], [x1 - 0.35, y + 0.08, z + 0.25], { bevel: 0 });
  };
  deck(x - 1.5, 0.2, x + 1.5, 3.2);
  for (const at of [0.6, x - 1.5, width - 3.6]) deck(at, 7.4, at + 3, depth - 0.3);
  // Feeders to the outer lanes.
  belt(kit, accent!, body!, 1, width - 1, 5.4, 7.6, y);
  kit.cylinder(accent!, [x, y, 4.6], 2.7, 0.6, { sides: 32 });
  kit.animate(
    "spin",
    [x, y, 4.6],
    (diverter) => {
      diverter.cylinder(body!, [x, y + 0.5, 4.6], 1.9, 0.6, { sides: 32 });
      diverter.box(accent!, [x - 0.3, y + 0.75, 3], [x + 0.3, y + 1, 6.2]);
      diverter.slab(
        accent!,
        [
          [x - 0.35, y + 0.75],
          [x + 0.35, y + 0.75],
          [x, y + height - 2],
        ],
        4.3,
        4.9,
      );
    },
    { period: 4 },
  );
  kit.animate(
    "slide",
    [0, 0, 0],
    (load) => {
      for (const at of [0.6, x - 1.5, width - 3.6])
        crate(load, accent!, body!, [at + 0.6, y + 0.1, 7.6], 1.8, 1.3, 1.8);
    },
    { period: 2, by: [0, 0, 1.1] },
  );
  crate(kit, accent!, body!, [x - 0.9, y + 0.1, 0.6], 1.8, 1.3, 1.8);
  for (const at of [0.8, width - 0.8]) {
    rod(kit, body!, [at, 0.4, 4], [at, height - 0.4, 4], 0.3);
  }
  kit.animate("blink", [0, 0, 0], (lamps) => {
    for (const at of [0.8, width - 0.8]) beacon(lamps, accent!, light!, [at, height - 0.6, 4]);
  });
};

/** A blast wall between steel posts, its parapet striped. */
export const firewall: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  plinth(kit, accent!, 0, 0, width, depth, 0.5);
  const top = height - 1.8;
  const each = (top - 0.5) / 4;
  kit.box(accent!, [0.6, 0.5, 0.9], [width - 0.6, top, depth - 0.9]);
  for (let row = 0; row < 4; row++) {
    for (let x = row % 2 ? -1.4 : 0.2; x < width - 1; x += 2.8) {
      const [a, b] = [Math.max(0.8, x), Math.min(width - 0.8, x + 2.6)];
      if (b - a > 0.5) kit.box(body!, [a, 0.55 + row * each, 0.6], [b, 0.4 + (row + 1) * each, depth - 0.6]);
    }
  }
  kit.box(body!, [0.3, top, 0.5], [width - 0.3, height - 0.3, depth - 0.5]);
  stripes(kit, accent!, 0.5, top + 0.1, width - 0.5, height - 0.4, depth - 0.5, 0.65);
  for (const x of [0.1, width - 1]) {
    kit.box(body!, [x, 0, 0.3], [x + 0.9, height, depth - 0.3]);
    // The two take turns.
    kit.animate("blink", [0, 0, 0], (lamp) => beacon(lamp, accent!, light!, [x + 0.45, height, depth / 2], 0.45), {
      period: x < 1 ? 1.5 : 2.1,
    });
  }
};

/** A radio junction: three aerials over a cabinet of pipes. */
export const router: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  plinth(kit, accent!, 0.2, 0.3, width - 0.2, depth - 0.1);
  const [deck, front] = [3.6, depth - 0.8];
  kit.box(body!, [0.8, 0.6, 0.8], [width - 0.8, deck, front]);
  kit.box(accent!, [0.6, deck, 0.6], [width - 0.6, deck + 0.4, front + 0.2]);
  for (const x of [1.8, width / 2, width - 1.8]) {
    const top = x === width / 2 ? height : height - 1.2;
    kit.cylinder(body!, [x, deck + 0.9, 1.9], 0.7, 1);
    rod(kit, accent!, [x, deck + 0.8, 1.9], [x, top, 1.9], 0.28);
    kit.sphere(accent!, [x, top, 1.9], 0.55);
  }
  // The rings ride up and down the aerials.
  kit.animate("bob", [0, 0, 0], (rings) => {
    for (const x of [1.8, width / 2, width - 1.8])
      rings.torus(body!, [x, x === width / 2 ? height - 1.4 : height - 2.6, 1.9], 0.7, 0.2);
  });
  kit.box(accent!, [1.6, 1.3, front - 0.1], [width - 1.6, 2.8, front + 0.2]);
  for (const odd of [0, 1]) {
    kit.animate(
      "blink",
      [0, 0, 0],
      (lamps) => {
        for (const i of [odd, odd + 2])
          lamps.sphere(light!, [2.4 + i * 1.7, 2.05, front + 0.2], 0.3, { surface: "glow" });
      },
      { period: odd ? 2.3 : 1.5 },
    );
  }
  kit.tube(
    body!,
    [
      [width - 0.8, 2.6, 1.8],
      [width - 0.1, 2.6, 2.2],
      [width - 0.3, 0.6, 3],
    ],
    0.3,
  );
};

/** A patch manifold: a row of ports, with pipes looping from one to another. */
export const networkSwitch: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  plinth(kit, accent!, 0, 0.2, width, depth - 0.2, 0.5);
  const front = depth - 0.6;
  kit.box(body!, [0.4, 0.5, 0.6], [width - 0.4, height - 0.5, front]);
  kit.box(accent!, [0.2, height - 0.7, 0.4], [width - 0.2, height - 0.45, front + 0.2]);
  const ports: number[] = [];
  for (let x = 1.1; x < width - 1.6; x += 1.5) {
    kit.box(accent!, [x, 1, front - 0.1], [x + 1.1, 2.3, front + 0.15]);
    ports.push(x + 0.55);
  }
  for (const odd of [0, 1]) {
    kit.animate(
      "blink",
      [0, 0, 0],
      (lamps) => {
        for (const x of ports.filter((_, i) => i % 2 === odd))
          lamps.sphere(light!, [x, 2.7, front], 0.24, { surface: "glow" });
      },
      { period: odd ? 2.3 : 1.5 },
    );
  }
  for (const [a, b, z] of [
    [1.6, 6.1, 1.6],
    [4.6, 10.6, 3],
    [7.6, 12.2, 4.2],
  ] as const) {
    for (const x of [a, b]) kit.cylinder(body!, [x, height - 0.2, z], 0.6, 0.6);
    kit.tube(
      accent!,
      [
        [a, height - 0.2, z],
        [a, height + 1, z],
        [(a + b) / 2, height + 1.3, z],
        [b, height + 1, z],
        [b, height - 0.2, z],
      ],
      0.32,
    );
  }
};

/** A portal over a conveyor: everything passes through it. */
export const gateway: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  plinth(kit, accent!, 0, 0.4, width, depth - 0.4, 0.3);
  // The way through runs front to back.
  kit.box(accent!, [3.1, 0.3, 0], [width - 3.1, 1.2, depth]);
  for (let z = 0.3; z < depth - 0.2; z += 0.7)
    kit.cylinder(mix(accent!, body!, 0.35), [width / 2, 1.2, z], 0.18, width - 6.6, { axis: "x", sides: 8 });
  kit.animate(
    "slide",
    [0, 0, 0],
    (load) => crate(load, accent!, body!, [width / 2 - 1.2, 1.35, depth - 2.3], 2.4, 1.8, 2),
    { period: 3, by: [0, 0, 2.6 - depth] },
  );
  const [out, lip] = [width - 0.4, height - 0.1];
  const arch: [number, number][] = [
    [0.4, 0.3],
    [2.8, 0.3],
    [2.8, height - 3.6],
    [3.8, height - 2.6],
    [width - 3.8, height - 2.6],
    [width - 2.8, height - 3.6],
    [width - 2.8, 0.3],
    [out, 0.3],
    [out, lip - 1.6],
    [out - 1.6, lip],
    [2, lip],
    [0.4, lip - 1.6],
  ];
  kit.slab(body!, arch, 1, depth - 1);
  stripes(kit, accent!, 2.4, height - 2.1, width - 2.4, height - 0.7, depth - 1, 0.6);
  for (const x of [1, width - 2.2]) kit.box(accent!, [x, 1.2, depth - 1.1], [x + 1.2, height - 4, depth - 0.9]);
  kit.animate(
    "blink",
    [0, 0, 0],
    (lamps) => {
      for (const x of [1.6, width - 1.6])
        lamps.sphere(light!, [x, height - 4.6, depth - 0.9], 0.4, { surface: "glow" });
    },
    { period: 1.5 },
  );
  kit.animate("blink", [0, 0, 0], (lamp) => beacon(lamp, accent!, light!, [width / 2, lip, depth / 2], 0.55), {
    period: 2.2,
  });
};

/** A signpost of destinations. */
export const dns: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [x, z] = [width / 2, depth / 2];
  plinth(kit, accent!, x - 2.2, 0, x + 2.2, depth, 0.5);
  kit.cylinder(body!, [x, 1, z], 1.1, 1.2);
  kit.cylinder(body!, [x, height / 2, z], 0.45, height - 0.6);
  kit.animate(
    "spin",
    [x, height - 0.1, z],
    (globe) => {
      globe.sphere(accent!, [x, height - 0.1, z], 0.75);
      globe.torus(body!, [x, height - 0.1, z], 0.95, 0.16, { axis: "x" });
      globe.box(accent!, [x - 1.5, height - 0.25, z - 0.15], [x + 1.5, height + 0.05, z + 0.15]);
    },
    { period: 4 },
  );
  /** A board pointing right (1) or left (-1). */
  const sign = (y: number, way: 1 | -1) => {
    const at = (u: number) => x + way * u;
    const board: [number, number][] = [
      [at(-1.8), y],
      [at(3.6), y],
      [at(4.9), y + 1.1],
      [at(3.6), y + 2.2],
      [at(-1.8), y + 2.2],
    ];
    if (way < 0) board.reverse();
    kit.slab(accent!, board, z + 0.2, z + 0.75);
    for (const [from, to] of [
      [-1, 0.2],
      [0.8, 3.2],
    ] as const) {
      kit.box(body!, [Math.min(at(from), at(to)), y + 0.8, z + 0.7], [Math.max(at(from), at(to)), y + 1.4, z + 0.85], {
        bevel: 0,
      });
    }
  };
  sign(height - 3.3, 1);
  sign(height - 6, -1);
  sign(height - 8.7, 1);
  kit.animate("blink", [0, 0, 0], (lamp) => beacon(lamp, accent!, light!, [x + 1.4, 0.5, depth - 0.6], 0.35), {
    period: 1.8,
  });
};

const depot = (kit: Kit, body: string, accent: string, x: number, z: number) => {
  kit.box(body, [x - 1.6, 0, z - 1.6], [x + 1.6, 2.2, z + 1.6]);
  kit.box(accent, [x - 1.8, 2.2, z - 1.8], [x + 1.8, 2.6, z + 1.8]);
  kit.box(accent, [x - 0.8, 0, z + 1.5], [x + 0.8, 1.5, z + 1.7], { bevel: 0 });
  crate(kit, accent, body, [x - 0.8, 2.6, z - 0.8], 1.6, 1.3, 1.6);
};

/** A globe on a stand, piped to a depot at each corner. */
export const cdn: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [x, z] = [width / 2, depth / 2];
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ] as const) {
    const [px, pz] = [x + sx * (x - 2), z + sz * (z - 2)];
    kit.tube(
      accent!,
      [
        [x, 0.7, z],
        [px, 0.7, pz],
      ],
      0.45,
    );
    depot(kit, body!, accent!, px, pz);
  }
  kit.cylinder(accent!, [x, 0.4, z], 2.6, 0.8);
  kit.cylinder(body!, [x, 2.2, z], 1.4, 3, { top: 0.8 });
  const r = 3.4;
  const y = height - r - 0.2;
  kit.cylinder(body!, [x, y - r, z], 0.7, 1.2);
  kit.sphere(body!, [x, y, z], r, { detail: 8 });
  for (const lift of [-1.8, 0, 1.8]) kit.torus(accent!, [x, y + lift, z], Math.sqrt(r * r - lift * lift), 0.16);
  // The meridians turn, and so the globe does.
  kit.animate(
    "spin",
    [x, y, z],
    (globe) => {
      for (const turn of [0.25, 1.35, 2.45]) {
        globe.tube(
          accent!,
          Array.from({ length: 25 }, (_, i) => {
            const a = (i / 24) * Math.PI * 2;
            return [
              x + Math.cos(a) * r * Math.sin(turn),
              y + Math.sin(a) * r,
              z + Math.cos(a) * r * Math.cos(turn),
            ] as const;
          }),
          0.16,
        );
      }
    },
    { period: 6 },
  );
  kit.animate("blink", [0, 0, 0], (lamp) => beacon(lamp, accent!, light!, [x, y + r - 0.2, z], 0.45));
};

/** A cloud held up on a gantry, with pipes down to the ground. */
export const cloud: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  plinth(kit, accent!, 1.6, 0.2, width - 1.6, depth - 0.2, 0.4);
  const [deck, z] = [4.4, depth / 2];
  truss(kit, accent!, 3, 1, width - 3, depth - 1, 0.4, deck, 1, 0.3);
  kit.box(body!, [1.2, deck, 0.6], [width - 1.2, deck + 0.8, depth - 0.6]);
  stripes(kit, accent!, 1.4, deck + 0.1, width - 1.4, deck + 0.7, depth - 0.6, 0.5);
  const base = deck + 0.8;
  kit.animate(
    "bob",
    [0, 0, 0],
    (puffs) => {
      for (const [cx, up, r] of [
        [3.2, 1.9, 2.3],
        [6.6, 3, 3.6],
        [10.4, 3.4, 3.4],
        [13, 2, 2.4],
      ] as const) {
        puffs.sphere(body!, [cx, base + up, z], r, { detail: 6, scale: [1, 1, Math.min(1, (z - 0.2) / r)] });
      }
      puffs.box(body!, [3, base + 0.2, 1], [width - 3, base + 2.6, depth - 1]);
    },
    { period: 4 },
  );
  for (const x of [5.4, width - 5.4]) rod(kit, accent!, [x, 0.4, depth - 0.8], [x, deck, depth - 0.8], 0.45);
  ladder(kit, accent!, width / 2 - 0.6, depth - 0.4, 0.3, deck + 0.8);
  rail(
    kit,
    accent!,
    [
      [1.4, depth - 0.7],
      [1.4, 0.8],
    ],
    base,
    1.1,
  );
  kit.animate("blink", [0, 0, 0], (lamp) => beacon(lamp, accent!, light!, [width - 2, base, depth - 1.2], 0.4));
};
