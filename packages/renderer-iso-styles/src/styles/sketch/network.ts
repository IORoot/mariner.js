/** Load balancer, firewall, router, switch, gateway, DNS, CDN and cloud. */
import type { Point } from "../../kit.ts";
import type { Model } from "../../style.ts";
import {
  back,
  bricks,
  circle,
  DARK,
  door,
  frame,
  front,
  left,
  paints,
  panel,
  planks,
  plinth,
  right,
  roof,
  rounds,
  stipple,
  stroke,
  top,
  walls,
  window,
} from "./draw.ts";

/** A signal box feeding three sheds, each down its own pipe. */
export const loadBalancer: Model = (kit, { body, accent, light }, theme) => {
  const paint = paints(theme);
  plinth(kit, paint, 0, 0, 14, 11, 0.6);
  const hut = (x0: number, z0: number, x1: number, z1: number, height: number) => {
    kit.box(paint.wash(body!), [x0, 0.6, z0], [x1, height, z1]);
    for (const [face, from, to] of walls([x0, 0.6, z0], [x1, height, z1]))
      bricks(kit, face, from, 0.6, to, height, 0.2);
    roof(kit, paint.deep(accent!), [x0 - 0.2, z0 - 0.2, x1 + 0.2, z1 + 0.2], height, 1.3);
    door(kit, paint, front(z1), (x0 + x1) / 2, 0.6, 0.9, height - 1);
  };
  hut(0.5, 3.6, 4, 7.4, 3.3);
  window(kit, right(4), 4.6, 1.6, 0.8, 0.9);
  for (const z of [0.5, 4.3, 8.1]) hut(10.8, z, 13.3, z + 2.3, 2.5);
  for (const z of [1.6, 5.4, 9.2]) {
    kit.tube(
      paint.stone,
      [
        [4, 1.1, 5.4],
        [6, 1.1, 5.4],
        [7.5, 1.1, z],
        [10.8, 1.1, z],
      ],
      0.3,
    );
    for (const x of [8.2, 10.4]) kit.cylinder(paint.deep(accent!), [x, 1.1, z], 0.45, 0.3, { axis: "x", sides: 12 });
  }
  kit.animate(
    "slide",
    [0, 0, 0],
    (flow) => {
      for (const z of [1.6, 5.4, 9.2]) flow.sphere(paint.deep(light!), [8.7, 1.55, z], 0.32, { surface: "glow" });
    },
    { by: [1.4, 0, 0], period: 1.5 },
  );
  // The wheel that shares it out.
  kit.cylinder(paint.stone, [6, 1.1, 5.4], 0.9, 1);
  kit.tube(
    DARK,
    [
      [6, 1.6, 5.4],
      [6, 2.4, 5.4],
    ],
    0.12,
  );
  kit.animate(
    "spin",
    [6, 2.4, 5.4],
    (wheel) => {
      wheel.torus(DARK, [6, 2.4, 5.4], 0.75, 0.12);
      for (const [dx, dz] of [
        [0.75, 0],
        [0, 0.75],
      ] as const)
        wheel.tube(
          DARK,
          [
            [6 - dx, 2.4, 5.4 - dz],
            [6 + dx, 2.4, 5.4 + dz],
          ],
          0.07,
        );
    },
    { period: 4 },
  );
};

/** A fortress wall: battlements, a barred gate and a watch fire at each end. */
export const firewall: Model = (kit, { body, accent, light }, theme) => {
  const paint = paints(theme);
  const stone = paint.wash(body!);
  plinth(kit, paint, 0, 0, 11, 3);
  kit.box(stone, [1.8, 0.9, 0.7], [9.2, 6.4, 2.3]);
  bricks(kit, front(2.3), 1.8, 0.9, 9.2, 6.4, 0.6);
  bricks(kit, back(0.7), 1.8, 0.9, 9.2, 6.4, 0.6);
  kit.box(paint.stone, [1.8, 6.4, 0.45], [9.2, 6.8, 2.55]);
  for (let x = 2.2; x < 9; x += 1.4) kit.box(stone, [x, 6.8, 0.55], [x + 0.8, 7.7, 2.45]);
  const towers = [0.1, 8.7] as const;
  for (const x of towers) {
    kit.box(stone, [x, 0.9, 0.3], [x + 2.2, 7.6, 2.7]);
    for (const [face, from, to] of walls([x, 0.9, 0.3], [x + 2.2, 7.6, 2.7]))
      bricks(kit, face, from, 0.9, to, 7.6, 0.4);
    kit.box(paint.stone, [x - 0.05, 7.6, 0.15], [x + 2.25, 8, 2.85]);
    for (const dx of [0, 1.55]) {
      for (const z of [0.15, 2.15]) kit.box(stone, [x + dx, 8, z], [x + dx + 0.65, 8.6, z + 0.7]);
    }
    window(kit, front(2.7), x + 1.1, 4.4, 0.5, 1.6, true);
    // The fire.
    kit.cylinder(DARK, [x + 1.1, 8.25, 1.5], 0.35, 0.5, { top: 0.6 });
  }
  kit.animate(
    "bob",
    [5.5, 9, 1.5],
    (flames) => {
      for (const x of towers) {
        flames.lathe(
          paint.deep(light!),
          [x + 1.1, 8.4, 1.5],
          [
            [0, 0],
            [0.55, 0.45],
            [0.3, 1.2],
            [0.4, 1.5],
            [0, 2.1],
          ],
          { sides: 9, surface: "glow" },
        );
        flames.line([
          [x + 0.9, 8.8, 2.05],
          [x + 1.2, 9.3, 2],
          [x + 1.05, 9.8, 1.9],
        ]);
      }
    },
    { period: 1.5 },
  );
  // The gate and its portcullis.
  const face = front(2.3);
  panel(kit, DARK, face, 4.3, 0.9, 6.7, 3.8, 0.15);
  const gate = front(2.45);
  for (let u = 4.6; u < 6.6; u += 0.45) panel(kit, paint.stone, gate, u, 1.1, u + 0.12, 3.8, 0.1);
  for (const v of [1.8, 2.7]) panel(kit, paint.stone, gate, 4.3, v, 6.7, v + 0.12, 0.1);
  for (let i = 0; i < 7; i++) {
    const a = Math.PI - (i * Math.PI) / 7;
    const b = a - Math.PI / 7 + 0.08;
    const at = (angle: number, r: number): [number, number] => [5.5 + Math.cos(angle) * r, 3.8 + Math.sin(angle) * r];
    kit.slab(paint.stone, [at(a, 1.2), at(a, 1.8), at(b, 1.8), at(b, 1.2)], 2.3, 2.6);
  }
  kit.slab(
    DARK,
    [
      [4.3, 3.8],
      [6.7, 3.8],
      [6.35, 4.6],
      [5.5, 5],
      [4.65, 4.6],
    ],
    2.3,
    2.42,
  );
};

/** A relay hut with two tall aerials, stayed with wire. */
export const router: Model = (kit, { body, accent, light }, theme) => {
  const paint = paints(theme);
  plinth(kit, paint, 0, 0, 10, 6);
  kit.box(paint.wash(body!), [0.7, 0.9, 0.7], [9.3, 3.5, 5.3]);
  for (const [face, from, to] of walls([0.7, 0.9, 0.7], [9.3, 3.5, 5.3])) bricks(kit, face, from, 0.9, to, 3.5, 0.2);
  kit.box(paint.deep(accent!), [0.4, 3.5, 0.4], [9.6, 4, 5.6]);
  for (let x = 1.2; x < 9.4; x += 0.8)
    stroke(kit, front(5.6), [
      [x, 3.5],
      [x, 4],
    ]);
  planks(kit, top(4), 0.5, 0.5, 9.5, 5.5, 1.1);
  // A row of lamps.
  for (let i = 0; i < 5; i++) {
    const x = 2 + i * 1.5;
    kit.torus(DARK, [x, 2.5, 5.38], 0.45, 0.1, { axis: "z" });
    frame(kit, front(5.3), x - 0.4, 1.3, x + 0.4, 1.7);
  }
  for (const odd of [0, 1]) {
    kit.animate(
      "blink",
      [5, 2.5, 5.3],
      (lamps) => {
        for (let i = odd; i < 5; i += 2)
          lamps.sphere(paint.deep(light!), [2 + i * 1.5, 2.5, 5.35], 0.36, { surface: "glow" });
      },
      { period: odd ? 2.6 : 1.7 },
    );
  }
  window(kit, right(9.3), 3, 1.7, 1.2, 1.1);
  for (const x of [1.7, 8.3]) {
    // A lattice mast.
    for (const dx of [-0.5, 0.5])
      kit.tube(
        paint.wood,
        [
          [x + dx, 4, 1.7],
          [x + dx * 0.25, 9.2, 1.7],
        ],
        0.1,
      );
    for (let i = 0, y = 4.3; y < 8.8; i++, y += 0.85) {
      const w = (k: number) => 0.5 - ((k - 4) / 5.2) * 0.375;
      kit.line([
        [x - w(y), y, 1.75],
        [x + w(y + 0.85), y + 0.85, 1.75],
        [x - w(y + 0.85), y + 0.85, 1.75],
        [x + w(y), y, 1.75],
      ]);
    }
    kit.animate(
      "throb",
      [x, 9.5, 1.7],
      (tip) => tip.sphere(paint.deep(light!), [x, 9.5, 1.7], 0.42, { surface: "glow" }),
      { period: 1.8 },
    );
    for (const radius of [0.9, 1.35]) {
      for (const [a, b] of [
        [-0.6, 0.6],
        [Math.PI - 0.6, Math.PI + 0.6],
      ] as const) {
        kit.line(
          Array.from({ length: 6 }, (_, i): Point => {
            const t = a + ((b - a) * i) / 5;
            return [x + Math.cos(t) * radius, 9.5 + Math.sin(t) * radius * 0.8, 1.7];
          }),
        );
      }
    }
  }
  kit.line([
    [1.7, 8.6, 1.7],
    [5, 6.2, 1.7],
    [8.3, 8.6, 1.7],
  ]);
  kit.line([
    [1.7, 8.6, 1.7],
    [0.5, 4, 4.5],
  ]);
  kit.line([
    [8.3, 8.6, 1.7],
    [9.5, 4, 4.5],
  ]);
  kit.box(paint.stone, [4.2, 4, 2], [5.8, 5, 3.6]);
  roof(kit, paint.deep(accent!), [4, 1.8, 6, 3.8], 5, 1);
};

/** An exchange: a long low hall with two rows of numbered ports. */
export const networkSwitch: Model = (kit, { body, accent, light }, theme) => {
  const paint = paints(theme);
  plinth(kit, paint, 0, 0, 14, 6, 0.5);
  kit.box(paint.wash(body!), [0.5, 0.5, 0.7], [13.5, 3.1, 5]);
  kit.box(paint.stone, [0.25, 3.1, 0.45], [13.75, 3.45, 5.25]);
  const face = front(5);
  for (let i = 0; i < 8; i++) {
    const u = 1.5 + i * 1.55;
    for (const v of [0.8, 1.95]) {
      panel(kit, paint.paper, face, u - 0.55, v - 0.1, u + 0.55, v + 0.9, 0.12);
      panel(kit, DARK, front(5.12), u - 0.38, v + 0.05, u + 0.38, v + 0.55, 0.06);
      panel(kit, DARK, front(5.12), u - 0.18, v + 0.55, u + 0.18, v + 0.72, 0.06);
    }
    // Patch leads looping out to the floor.
    if (i % 3 === 0)
      kit.tube(
        paint.deep(accent!),
        [
          [u, 1.1, 5.2],
          [u + 0.3, 0.6, 5.85],
          [u + 1.55, 0.65, 5.85],
          [u + 1.55, 1.1, 5.2],
        ],
        0.11,
      );
  }
  for (const odd of [0, 1]) {
    kit.animate(
      "blink",
      [7, 3.3, 5.3],
      (lamps) => {
        for (let i = odd; i < 8; i += 2)
          lamps.sphere(paint.deep(light!), [1.5 + i * 1.55, 3.45, 5.3], 0.24, { surface: "glow" });
      },
      { period: odd ? 2.4 : 1.6 },
    );
  }
  for (const f of [right(13.5), left(0.5), back(0.7)]) bricks(kit, f, 0.8, 0.5, 4.9, 3.1, 0.35);
  window(kit, right(13.5), 2.9, 1.2, 1.3, 1.2);
  for (const x of [1.3, 5.5, 9.7]) {
    kit.box(paint.deep(accent!), [x, 3.45, 1.5], [x + 3, 3.75, 4.2]);
    for (let u = x + 0.3; u < x + 3; u += 0.4)
      stroke(kit, top(3.75), [
        [u, 1.7],
        [u, 4],
      ]);
  }
};

/** A gatehouse: two stone piers, an arch and a roof, with the way through marked. */
export const gateway: Model = (kit, { body, accent, light }, theme) => {
  const paint = paints(theme);
  const stone = paint.wash(body!);
  plinth(kit, paint, 0, 0, 10, 4, 0.7);
  const arch: [number, number][] = [
    [0.5, 0.7],
    [3, 0.7],
    [3, 4],
    [3.4, 5],
    [4.2, 5.6],
    [5, 5.8],
    [5.8, 5.6],
    [6.6, 5],
    [7, 4],
    [7, 0.7],
    [9.5, 0.7],
    [9.5, 7],
    [0.5, 7],
  ];
  kit.slab(stone, arch, 0.6, 3.4);
  for (const f of [front(3.4), back(0.6)]) {
    bricks(kit, f, 0.5, 0.7, 2.9, 7, 0.5);
    bricks(kit, f, 7.1, 0.7, 9.5, 7, 0.5);
    bricks(kit, f, 3, 6, 7, 7, 0.5);
    // Voussoirs.
    const inner = arch.slice(2, 9);
    stroke(
      kit,
      f,
      inner.map(([u, v]) => [5 + (u - 5) * 1.3, 4 + (v - 4) * 1.3]),
    );
    for (const [u, v] of inner)
      stroke(kit, f, [
        [u, v],
        [5 + (u - 5) * 1.3, 4 + (v - 4) * 1.3],
      ]);
  }
  bricks(kit, right(9.5), 0.6, 0.7, 3.4, 7, 0.45);
  window(kit, front(3.4), 1.7, 3.6, 0.7, 1.4, true);
  window(kit, front(3.4), 8.3, 3.6, 0.7, 1.4, true);
  kit.box(paint.stone, [0.25, 7, 0.35], [9.75, 7.4, 3.65]);
  roof(kit, paint.deep(accent!), [0.4, 0.4, 9.6, 3.6], 7.4, 2.4);
  window(kit, front(3.6), 5, 7.75, 0.8, 1, true);
  // The arrow passing through.
  kit.animate(
    "slide",
    [5, 2.7, 1.5],
    (through) => {
      through.box(paint.deep(light!), [4.6, 2.3, 0.4], [5.4, 3.1, 1.9]);
      through.hull(paint.deep(light!), [
        [3.7, 2.3, 1.9],
        [6.3, 2.3, 1.9],
        [5, 2.3, 3.1],
        [3.7, 3.1, 1.9],
        [6.3, 3.1, 1.9],
        [5, 3.1, 3.1],
      ]);
    },
    { by: [0, 0, 0.9], period: 1.8 },
  );
  for (let z = 0.6; z < 4; z += 0.9)
    stroke(kit, top(0.7), [
      [3.2, z],
      [6.8, z],
    ]);
};

/** A signpost: boards with names on, pointing both ways, under a little cap. */
export const dns: Model = (kit, { body, accent, light }, theme) => {
  const paint = paints(theme);
  plinth(kit, paint, 2.2, 0, 7.8, 3);
  kit.box(paint.stone, [4, 0.9, 0.7], [6, 1.9, 2.3]);
  for (const [face, from, to] of walls([4, 0.9, 0.7], [6, 1.9, 2.3])) bricks(kit, face, from, 0.9, to, 1.9, 0.8);
  kit.box(paint.wood, [4.55, 1.9, 1.05], [5.45, 10.6, 1.95]);
  stroke(kit, front(1.95), [
    [4.85, 2.3],
    [4.8, 3.6],
  ]);
  stroke(kit, right(5.45), [
    [1.5, 3],
    [1.4, 6],
  ]);
  const board = (v: number, way: 1 | -1, reach: number) => {
    const u = (d: number) => 5 + way * d;
    kit.slab(
      paint.wash(body!),
      [
        [u(-1.4), v],
        [u(reach - 1), v],
        [u(reach), v + 0.9],
        [u(reach - 1), v + 1.8],
        [u(-1.4), v + 1.8],
      ],
      1.95,
      2.45,
    );
    const face = front(2.45);
    stroke(kit, face, [
      [u(-1.15), v + 0.2],
      [u(reach - 1.1), v + 0.2],
      [u(reach - 0.35), v + 0.9],
      [u(reach - 1.1), v + 1.6],
      [u(-1.15), v + 1.6],
      [u(-1.15), v + 0.2],
    ]);
    for (let d = -0.7, i = 0; d < reach - 1.4; d += 0.55, i++) {
      stroke(kit, face, [
        [u(d), v + 0.6],
        [u(d + 0.1), v + 1.25],
        [u(d + 0.35), v + (i % 2 ? 0.6 : 1.25)],
        [u(d + 0.3), v + (i % 3 ? 0.9 : 0.6)],
      ]);
    }
    for (const d of [-1.05, 0.55]) kit.sphere(DARK, [u(d), v + 0.9, 2.5], 0.12);
  };
  board(7.6, 1, 4.6);
  board(5.2, -1, 4.6);
  board(2.9, 1, 3.6);
  kit.box(paint.stone, [4.3, 10.6, 0.8], [5.7, 10.9, 2.2]);
  roof(kit, paint.deep(accent!), [3.9, 0.4, 6.1, 2.6], 10.9, 1.3, "point");
  kit.animate(
    "blink",
    [5, 12.4, 1.5],
    (lamp) => lamp.sphere(paint.deep(light!), [5, 12.4, 1.5], 0.45, { surface: "glow" }),
    { period: 2 },
  );
};

/** A great globe on a pedestal, wired to a little copy of itself at each corner. */
export const cdn: Model = (kit, { body, accent, light }, theme) => {
  const paint = paints(theme);
  plinth(kit, paint, 0, 0, 13, 13, 0.6);
  const globe = (x: number, y: number, z: number, r: number, meridians: number, lines = kit) => {
    kit.sphere(paint.wash(body!), [x, y, z], r, { detail: 4 });
    for (let i = 0; i < meridians; i++) {
      const a = (i / meridians) * Math.PI;
      lines.line(
        Array.from({ length: 33 }, (_, k): Point => {
          const t = (k / 32) * Math.PI * 2;
          return [
            x + Math.sin(a) * Math.cos(t) * (r + 0.07),
            y + Math.sin(t) * (r + 0.07),
            z + Math.cos(a) * Math.cos(t) * (r + 0.07),
          ];
        }),
      );
    }
    for (const lat of [-0.6, 0, 0.6])
      kit.line(circle(x, y + Math.sin(lat) * (r + 0.07), z, Math.cos(lat) * (r + 0.07)));
  };
  kit.cylinder(paint.stone, [6.5, 1.3, 6.5], 2.4, 1.4);
  rounds(kit, 6.5, 6.5, 2.4, 0.6, 2, 0.6);
  kit.cylinder(paint.deep(accent!), [6.5, 2.7, 6.5], 0.9, 1.4);
  kit.animate("spin", [6.5, 7, 6.5], (turning) => globe(6.5, 7, 6.5, 3.6, 5, turning), { period: 6 });
  kit.torus(DARK, [6.5, 7, 6.5], 4.3, 0.13);
  kit.animate(
    "spin",
    [6.5, 7, 6.5],
    (orbit) => orbit.sphere(paint.deep(light!), [6.5 + 4.3 * 0.71, 7, 6.5 + 4.3 * 0.71], 0.45, { surface: "glow" }),
    { period: 4 },
  );
  kit.tube(
    DARK,
    [
      [6.5, 10.6, 6.5],
      [6.5, 11.6, 6.5],
    ],
    0.1,
  );
  kit.sphere(paint.deep(light!), [6.5, 11.8, 6.5], 0.25, { surface: "glow" });
  for (const x of [1.7, 11.3]) {
    for (const z of [1.7, 11.3]) {
      kit.box(paint.stone, [x - 1.2, 0.6, z - 1.2], [x + 1.2, 2, z + 1.2]);
      for (const [face, from, to] of walls([x - 1.2, 0.6, z - 1.2], [x + 1.2, 2, z + 1.2]))
        bricks(kit, face, from, 0.6, to, 2, 0.6);
      globe(x, 3, z, 1, 3);
      kit.tube(
        paint.deep(accent!),
        [
          [x, 1, z],
          [(x + 6.5) / 2, 0.75, (z + 6.5) / 2],
          [6.5, 1, 6.5],
        ],
        0.18,
      );
    }
  }
};

/** A cloud afloat above its tether, with a cottage riding on it. */
export const cloud: Model = (kit, { body, accent, light }, theme) => {
  const paint = paints(theme);
  plinth(kit, paint, 5.5, 0.3, 10.5, 3.7);
  kit.cylinder(paint.stone, [8, 1.4, 2], 0.6, 1);
  kit.tube(
    paint.wood,
    [
      [8, 1.8, 2],
      [7.6, 2.8, 2],
      [8.4, 3.6, 2],
      [8, 4.6, 2],
    ],
    0.17,
  );
  kit.animate(
    "bob",
    [8, 7, 2],
    (float) => {
      const puff = paint.wash(body!);
      for (const [x, y, r] of [
        [2.3, 5.6, 2],
        [5, 6.3, 2.7],
        [8.4, 6.5, 2.9],
        [11.6, 6.2, 2.6],
        [13.8, 5.6, 1.9],
      ] as const) {
        const squash = Math.min(1, 1.9 / r);
        float.sphere(puff, [x, y, 2], r, { scale: [1, 1, squash], detail: 4 });
        // Curls of the pen inside each puff.
        const curl = (scale: number, from: number, to: number) =>
          float.line(
            Array.from({ length: 10 }, (_, i): Point => {
              const t = from + ((to - from) * i) / 9;
              const [dx, dy] = [Math.cos(t) * r * scale, Math.sin(t) * r * scale];
              return [x + dx, y + dy, 2 + Math.sqrt(Math.max(0, r * r - dx * dx - dy * dy)) * squash + 0.08];
            }),
          );
        curl(0.68, 1.7, 3.3);
        curl(0.5, 3.7, 5);
      }
      float.box(paint.wood, [5.6, 8.7, 0.6], [10.8, 9.1, 3.4]);
      planks(float, front(3.4), 5.6, 8.7, 10.8, 9.1, 0.5);
      float.box(paint.paper, [6.4, 9.1, 0.9], [9.2, 11.2, 3]);
      bricks(float, right(9.2), 0.9, 9.1, 3, 11.2, 0.4);
      door(float, paint, front(3), 7.2, 9.1, 0.8, 1.5);
      window(float, front(3), 8.5, 9.8, 0.6, 0.8);
      roof(float, paint.deep(accent!), [6.1, 0.6, 9.5, 3.3], 11.2, 1.6);
      for (const x of [5.75, 10.5])
        float.tube(
          DARK,
          [
            [x, 9.1, 3.2],
            [x, 10, 3.2],
          ],
          0.07,
        );
      float.line([
        [5.75, 10, 3.2],
        [6.4, 9.7, 3.2],
      ]);
      float.line([
        [10.5, 10, 3.2],
        [9.2, 9.7, 3.2],
      ]);
      float.sphere(paint.deep(light!), [10.5, 10.2, 3.2], 0.25, { surface: "glow" });
    },
    { period: 5 },
  );
};
