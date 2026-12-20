/** Load balancer, firewall, router, switch, gateway, DNS, CDN and cloud. */
import type { Model } from "../../style.ts";
import {
  casing,
  code,
  CREAM,
  dark,
  disc,
  front,
  lamp,
  NAVY,
  ORANGE,
  pale,
  plate,
  screen,
  screws,
  shadow,
  side,
  SLATE,
  STEEL,
  stick,
  stroke,
  top,
  vents,
  wheel,
} from "./parts.ts";

/** A dispatcher with a lever, its hoses running to three small units. */
export const loadBalancer: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  shadow(kit, 0.4, 0.4, width - 0.4, depth - 0.4);
  casing(kit, SLATE, [0.2, 0, 0.2], [width - 0.2, 0.9, depth - 0.2], 0.35);
  screws(kit, top(0.9), 0.2, 0.2, width - 0.2, depth - 0.2, 0.7);
  const cz = depth / 2;
  for (const z of [2, cz, depth - 2]) {
    kit.tube(
      NAVY,
      [
        [4, 1.4, cz],
        [6.5, 1.3, cz],
        [8, 1.3, z],
        [9.5, 1.4, z],
      ],
      0.35,
    );
    casing(kit, accent!, [9.3, 0.9, z - 1.3], [width - 0.8, 3.4, z + 1.3], 0.45);
    lamp(kit, side(width - 0.8), -z, 2.2, 0.6);
  }
  for (const [rows, period] of [
    [[2, depth - 2], 2],
    [[cz], 1.4],
  ] as const) {
    kit.animate(
      "blink",
      [11.2, 3.4, cz],
      (lamps) => {
        for (const z of rows) disc(lamps, light!, top(3.4), 11.2, z, 0.45, 0.2);
      },
      { period },
    );
  }
  casing(kit, body!, [0.8, 0.9, cz - 2.6], [5.2, height - 1.6, cz + 2.6], 0.7);
  const face = front(cz + 2.6);
  screen(kit, face, 1.4, 2.6, 4.6, height - 2.4);
  stroke(
    kit,
    face,
    [
      [1.9, 3.6],
      [2.7, 3.6],
      [4, 4.2],
    ],
    0.26,
  );
  stroke(
    kit,
    face,
    [
      [2.7, 3.6],
      [4, 3],
    ],
    0.26,
  );
  code(kit, face, "LB-3", 1.9, 1.65, 0.8);
  kit.animate("bob", [2.6, height - 1, cz - 0.8], (lever) => stick(lever, 2.6, height - 1.6, cz - 0.8, 1.5), {
    period: 2.5,
  });
};

/** A wall of bolted armour blocks with battlements and a warning lamp. */
export const firewall: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [z0, z1] = [0.3, depth - 0.3];
  shadow(kit, 0.2, z0, width - 0.2, z1);
  const tall = (height - 1.4) / 3;
  const span = width - 0.4;
  for (let row = 0; row < 3; row++) {
    const cuts = row % 2 ? [0, 0.2, 0.68, 1] : [0, 0.45, 1];
    for (let i = 1; i < cuts.length; i++) {
      const [a, b] = [0.2 + cuts[i - 1]! * span, 0.2 + cuts[i]! * span];
      casing(kit, (row + i) % 3 ? body! : dark(body!), [a, row * tall, z0], [b, (row + 1) * tall, z1], 0.35);
      screws(kit, front(z1), a, row * tall, b, (row + 1) * tall, 0.4);
    }
  }
  for (let x = 0.2; x < width - 2; x += 3.9)
    casing(kit, accent!, [x, height - 1.4, z0], [x + 2.8, height - 0.3, z1], 0.3);
  screen(kit, front(z1), 3.4, tall + 0.3, 7.6, tall * 2 + 0.5, light);
  code(kit, front(z1), "STOP", 3.95, tall + 0.85, 1.1, 0.26);
  kit.cylinder(NAVY, [width / 2, height - 0.9, depth / 2], 0.6, 1, { sides: 10 });
  kit.animate(
    "blink",
    [width / 2, height - 0.3, depth / 2],
    (warning) => warning.sphere(ORANGE, [width / 2, height - 0.3, depth / 2], 0.75, { surface: "glow" }),
    { period: 1.5 },
  );
};

/** A squat radio set with two antennae. */
export const router: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [x0, x1, z0, z1] = [0.3, width - 0.3, 0.5, depth - 0.5];
  shadow(kit, x0, z0, x1, z1);
  for (const x of [1.6, width - 1.6]) wheel(kit, [x, 0.7, z1 - 0.2], 0.7, 0.7, true);
  casing(kit, body!, [x0, 0.7, z0], [x1, 4.4, z1], 0.7);
  const face = front(z1);
  lamp(kit, face, 1.7, 2.9, 0.75);
  lamp(kit, face, width - 1.7, 2.9, 0.75);
  vents(kit, face, 3.1, 1.8, 3.8, 9);
  code(kit, side(x1), "RT-5", -z1 + 0.8, 1.9, 1);
  casing(kit, accent!, [2.2, 4.3, z0 + 0.5], [width - 2.2, 5.2, z1 - 0.8], 0.3);
  screen(kit, top(5.2), 3.2, z0 + 1, width - 3.2, z1 - 1.3, light);
  for (const [x, lean] of [
    [1.3, -0.5],
    [width - 1.3, 0.5],
  ] as const) {
    kit.cylinder(NAVY, [x, 4.7, z0 + 0.8], 0.5, 0.7, { sides: 10 });
    kit.tube(
      STEEL,
      [
        [x, 4.7, z0 + 0.8],
        [x + lean, height - 0.4, z0 + 0.8],
      ],
      0.22,
    );
  }
  kit.animate(
    "blink",
    [width / 2, height - 0.4, z0 + 0.8],
    (tips) => {
      for (const x of [0.8, width - 0.8]) tips.sphere(ORANGE, [x, height - 0.4, z0 + 0.8], 0.5, { surface: "glow" });
    },
    { period: 2 },
  );
};

/** A long flat patch unit: two rows of ports and a lamp above each pair. */
export const networkSwitch: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [x0, x1, z0, z1] = [0.2, width - 0.2, 0.6, depth - 0.6];
  shadow(kit, x0, z0, x1, z1);
  for (const x of [0.8, width - 2.2]) casing(kit, NAVY, [x, 0, z0 + 0.3], [x + 1.4, 0.6, z1 - 0.3], 0.2);
  casing(kit, body!, [x0, 0.4, z0], [x1, height, z1], 0.5);
  const face = front(z1);
  plate(kit, accent!, face, 1, 0.9, width - 3.2, height - 0.5, 0.1);
  for (let x = 1.35; x < width - 4; x += 1.25) {
    for (const y of [1.15, 2.3]) plate(kit, NAVY, face, x, y, x + 0.85, y + 0.75, 0.15);
  }
  lamp(kit, face, width - 1.7, 2.1, 0.8);
  for (const [odd, period] of [
    [0, 1.6],
    [1, 2.2],
  ] as const) {
    kit.animate(
      "blink",
      [width / 2, height, z1 - 1],
      (lamps) => {
        for (let x = 1.6 + odd * 1.6; x < width - 1; x += 3.2) disc(lamps, light!, top(height), x, z1 - 1, 0.35, 0.2);
      },
      { period },
    );
  }
  code(kit, top(height), "SW", 1.4, z0 + 0.7, 0.1);
  vents(kit, side(x1), -z1 + 0.9, 1.2, 3, 7);
};

/** A checkpoint: two stout posts and a signal box across them. */
export const gateway: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  shadow(kit, 0.3, 0.4, width - 0.3, depth - 0.4);
  const face = front(depth - 0.4);
  for (const x of [0.2, width - 3.2]) {
    casing(kit, accent!, [x, 0, 0.2], [x + 3, 1.1, depth - 0.2], 0.3);
    casing(kit, body!, [x + 0.4, 1.1, 0.6], [x + 2.6, height - 3.4, depth - 0.6], 0.4);
    kit.animate("blink", [x + 1.5, 4.6, depth], (post) => lamp(post, front(depth - 0.6), x + 1.5, 4.6, 0.7), {
      period: x < 1 ? 2 : 2.8,
    });
    vents(kit, front(depth - 0.6), x + 0.95, 2, 3, 3);
  }
  casing(kit, body!, [0.4, height - 3.4, 0.4], [width - 0.4, height - 0.4, depth - 0.4], 0.8);
  screen(kit, face, 2.4, height - 3, width - 2.4, height - 0.9, light);
  const y = height - 1.95;
  kit.animate(
    "slide",
    [0, 0, 0],
    (arrow) => {
      stroke(
        arrow,
        face,
        [
          [3, y],
          [6, y],
          [5.2, y + 0.55],
        ],
        0.26,
      );
      stroke(
        arrow,
        face,
        [
          [6, y],
          [5.2, y - 0.55],
        ],
        0.26,
      );
    },
    { period: 1.5, by: [1, 0, 0] },
  );
  screws(kit, face, 0.4, height - 3.4, width - 0.4, height - 0.4);
  casing(kit, accent!, [3.2, height - 0.5, 1], [width - 3.2, height, depth - 1], 0.2);
};

/** A signpost on a little cart, its boards pointing both ways. */
export const dns: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const cx = width / 2;
  shadow(kit, cx - 2.2, 0.3, cx + 2.2, depth - 0.3);
  casing(kit, accent!, [cx - 2.2, 0.5, 0.2], [cx + 2.2, 2, depth - 0.3], 0.45);
  for (const x of [cx - 1.5, cx + 1.5]) wheel(kit, [x, 0.6, depth - 0.3], 0.6, 0.35, true);
  kit.box(STEEL, [cx - 0.4, 2, 1], [cx + 0.4, height - 0.6, 2]);
  const board = (colour: string, y: number, way: 1 | -1, text: string) => {
    const x = (at: number) => cx + at * way;
    const outline: [number, number][] = [
      [x(-3.2), y],
      [x(3.4), y],
      [x(4.8), y + 1.3],
      [x(3.4), y + 2.6],
      [x(-3.2), y + 2.6],
    ];
    kit.slab(colour, way > 0 ? outline : outline.reverse(), 0.8, 2.3);
    const face = front(2.3);
    code(kit, face, text, Math.min(x(-2.5), x(1.9)), y + 0.65, 1.3);
    for (const at of [-2.8, 3.3]) disc(kit, CREAM, face, x(at), y + 1.3, 0.18, 0.08);
  };
  board(body!, 8, 1, "DNS-A");
  board(pale(body!), 4.2, -1, "53-IP");
  kit.animate(
    "blink",
    [cx, height - 0.1, 1.5],
    (beacon) => beacon.sphere(light!, [cx, height - 0.1, 1.5], 0.6, { surface: "glow" }),
    { period: 2 },
  );
};

/** A globe on a rig, hosed to a copy of itself in a box at each corner. */
export const cdn: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [cx, cz] = [width / 2, depth / 2];
  shadow(kit, 1, 1, width - 1, depth - 1);
  for (const x of [0.3, width - 3.3]) {
    for (const z of [0.3, depth - 3.3]) {
      kit.tube(
        NAVY,
        [
          [cx, 1, cz],
          [x + 1.5, 1, z + 1.5],
        ],
        0.3,
      );
      casing(kit, accent!, [x, 0, z], [x + 3, 2.2, z + 3], 0.55);
      lamp(kit, front(z + 3), x + 1.5, 1.2, 0.55);
    }
  }
  kit.animate(
    "blink",
    [cx, 2.2, cz],
    (copies) => {
      for (const x of [1.8, width - 1.8])
        for (const z of [1.8, depth - 1.8]) disc(copies, light!, top(2.2), x, z, 0.75, 0.18);
    },
    { period: 2.5 },
  );
  casing(kit, SLATE, [cx - 2, 0, cz - 2], [cx + 2, 2.6, cz + 2], 0.6);
  code(kit, front(cz + 2), "CDN", cx - 1.3, 0.8, 1.1);
  const [r, y] = [4.4, height - 4.6];
  kit.cylinder(STEEL, [cx, 3, cz], 0.9, 1.2);
  kit.sphere(body!, [cx, y, cz], r, { detail: 5, edges: false });
  // Latitude and longitude, inked, with the equator a raised seam.
  for (const lift of [-0.55, 0.55]) kit.torus(NAVY, [cx, y + lift * r, cz], Math.sqrt(1 - lift * lift) * r, 0.07);
  kit.torus(light!, [cx, y, cz], r + 0.05, 0.25);
  kit.animate(
    "spin",
    [cx, y, cz],
    (meridians) => {
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 4 + 0.2;
        meridians.line(
          Array.from({ length: 33 }, (_, k): [number, number, number] => {
            const b = (k / 32) * Math.PI * 2;
            const out = Math.sin(b) * (r + 0.05);
            return [cx + Math.cos(a) * out, y + Math.cos(b) * (r + 0.05), cz + Math.sin(a) * out];
          }),
        );
      }
    },
    { period: 6 },
  );
  kit.cylinder(NAVY, [cx, y + r + 0.1, cz], 0.8, 0.4);
};

/** A puffy cloud of a casing, dozing above its little charging dock. */
export const cloud: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const cx = width / 2;
  shadow(kit, 3, 0.6, width - 3, depth - 0.6, 2);
  casing(kit, accent!, [cx - 3, 0, 0.4], [cx + 3, 1.4, depth - 0.4], 0.4);
  vents(kit, front(depth - 0.4), cx - 1.2, 0.35, 1.05, 6);
  kit.cylinder(STEEL, [cx, 2.3, depth / 2], 0.6, 2, { sides: 10 });
  // Dozing: it rises and sinks on its stem.
  kit.animate(
    "bob",
    [cx, 6, depth / 2],
    (puff) => {
      /** The bumps along the top, each an arc of a circle: centre, radius, from and to in degrees. */
      const bumps = [
        [12.9, 5.9, 2.9, -90, 75],
        [9.4, 7.7, 4.1, 20, 125],
        [4.6, 7, 3, 60, 185],
        [2.9, 5.2, 2.7, 140, 270],
      ] as const;
      const outline = bumps.flatMap(([x, y, r, from, to]) =>
        Array.from({ length: 9 }, (_, i): [number, number] => {
          const a = ((from + ((to - from) * i) / 8) * Math.PI) / 180;
          return [x + Math.cos(a) * r, Math.min(height, y + Math.sin(a) * r)];
        }),
      );
      puff.slab(body!, outline, 0.5, depth - 0.5);
      const face = front(depth - 0.5);
      lamp(puff, face, 4.6, 5.9, 1.1);
      lamp(puff, face, 10.4, 5.9, 1.1);
      screen(puff, face, 6.2, 3.4, 8.8, 4.9, light);
      code(puff, face, "CLD-9", 5.6, 8.2, 1.2);
      screws(puff, face, 1.6, 2.9, width - 1.6, 5);
    },
    { period: 5 },
  );
};
