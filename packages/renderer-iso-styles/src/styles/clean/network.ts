/** Load balancer, firewall, router, switch, gateway, DNS, CDN and cloud. */
import type { Model } from "../../style.ts";
import {
  CASE,
  DARK,
  DEEP,
  dot,
  drum,
  feet,
  FOOT,
  front,
  handle,
  PALE,
  patch,
  right,
  rounded,
  screen,
  shadow,
  slots,
  soft,
  STONE,
  TAUPE,
  top,
  winking,
} from "./parts.ts";

/** A manifold: one inlet block at the back feeding three outlet modules at the front. */
export const loadBalancer: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  feet(kit, 0.2, 0.2, width - 0.2, depth - 0.2);
  const deck = 1.8;
  kit.box(body!, [0.2, FOOT, 0.2], [width - 0.2, deck, depth - 0.2], { bevel: 0.45 });
  kit.box(body!, [4, deck - 0.1, 0.7], [width - 4, height - 0.4, 4], { bevel: 0.5 });
  kit.box(accent!, [4.5, height - 0.5, 1.2], [width - 4.5, height, 3.5], { bevel: 0.2 });
  screen(kit, front(4), 5, deck + 0.5, width - 5, height - 1, accent!, light!, false);
  for (const x of [2.4, width / 2, width - 2.4]) {
    kit.tube(
      accent!,
      [
        [width / 2 + (x - width / 2) * 0.25, deck + 0.3, 4],
        [width / 2 + (x - width / 2) * 0.55, deck + 0.3, 5.4],
        [x, deck + 0.3, 6],
        [x, deck + 0.3, 7.4],
      ],
      0.45,
    );
    kit.box(DARK, [x - 1.6, deck - 0.1, 7.2], [x + 1.6, deck + 1.7, depth - 0.8], { bevel: 0.35 });
    patch(kit, CASE, top(deck + 1.7), x - 1.2, 7.6, x + 1.2, depth - 1.2, 0.12);
  }
  winking(kit, 2, (lamps) => {
    for (const x of [2.4, width / 2, width - 2.4])
      dot(lamps, light!, front(depth - 0.8), x, deck + 0.8, 0.33, 0.16, "glow");
  });
  // Requests going out along the hoses.
  kit.animate(
    "slide",
    [0, 0, 0],
    (requests) => {
      for (const x of [2.4, width / 2, width - 2.4])
        requests.sphere(light!, [x, deck + 0.75, 5.8], 0.34, { surface: "glow" });
    },
    { period: 1.5, by: [0, 0, 1.2] },
  );
  slots(kit, front(depth - 0.2), 1.2, 0.8, 5, 1.5, 2);
};

/** A fire wall: courses of rounded bricks between steel posts, with a status plate. */
export const firewall: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  shadow(kit, 0.2, 0.3, width - 0.2, depth - 0.2);
  kit.box(DARK, [0.2, 0, 0.2], [width - 0.2, 0.8, depth - 0.2], { bevel: 0.25 });
  const courses = 5;
  const each = (height - 1.5) / courses;
  kit.box(TAUPE, [0.6, 0.7, 0.8], [width - 0.6, height - 0.6, depth - 0.8]);
  for (let row = 0; row < courses; row++) {
    const y = 0.8 + row * each;
    for (let x = row % 2 ? -1.2 : 0; x < width - 0.8; x += 2.45) {
      const [a, b] = [Math.max(0.5, x + 0.5), Math.min(width - 0.5, x + 2.8)];
      if (b - a > 0.4) kit.box(body!, [a, y + 0.07, 0.6], [b, y + each - 0.07, depth - 0.6], { bevel: 0.16 });
    }
  }
  kit.box(accent!, [0.3, height - 0.7, 0.45], [width - 0.3, height, depth - 0.45], { bevel: 0.2 });
  const z = depth - 0.6;
  kit.box(CASE, [width / 2 - 1.7, 2.7, z - 0.1], [width / 2 + 1.7, 6.3, z + 0.35], { bevel: 0.15 });
  const c = width / 2;
  soft(
    kit,
    accent!,
    [
      [c - 1, 5.8],
      [c + 1, 5.8],
      [c + 1, 4.4],
      [c, 3.2],
      [c - 1, 4.4],
    ],
    z + 0.3,
    z + 0.55,
    0.06,
  );
  winking(kit, 1.8, (lamp) => dot(lamp, light!, front(z + 0.55), c, 4.8, 0.4, 0.1, "glow"));
};

export const router: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  feet(kit, 0.3, 0.6, width - 0.3, depth - 0.2);
  const deck = 3;
  kit.box(body!, [0.3, FOOT, 0.6], [width - 0.3, deck, depth - 0.2], { bevel: 0.8 });
  kit.box(accent!, [1.1, deck - 0.1, 2], [width - 1.1, deck + 0.25, depth - 1], { bevel: 0.12 });
  slots(kit, top(deck + 0.25), 2.2, 2.5, width - 2.2, depth - 1.5, 3, DEEP);
  for (const x of [1.3, width / 2, width - 1.3]) {
    drum(kit, TAUPE, x, 1.4, 0.5, deck - 0.2, deck + 0.7, 0.15);
    drum(kit, DARK, x, 1.4, 0.3, deck + 0.5, x === width / 2 ? height : height - 1, 0.28);
  }
  const face = front(depth - 0.2);
  patch(kit, DEEP, face, 1.2, 1.1, width - 1.2, 2.3, 0.1);
  dot(kit, light!, face, 2, 1.7, 0.22, 0.2, "glow");
  for (const [lamps, period] of [
    [[1, 3], 1.5],
    [[2, 4], 2.3],
  ] as const) {
    winking(kit, period, (part) => {
      for (const i of lamps) dot(part, i === 4 ? accent! : light!, face, 2 + i * 0.9, 1.7, 0.24, 0.2, "glow");
    });
  }
  patch(kit, STONE, face, width - 3.2, 1.45, width - 1.8, 1.95, 0.18);
  slots(kit, right(width - 0.3), 1.8, 1.2, depth - 1.4, 2.4, 3);
};

export const networkSwitch: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  feet(kit, 0.3, 0.4, width - 0.3, depth - 0.4);
  const z = depth - 0.4;
  kit.box(body!, [0.3, FOOT, 0.4], [width - 0.3, height, z], { bevel: 0.35 });
  const face = front(z);
  patch(kit, DARK, face, 1.3, 0.8, width - 1.3, height - 0.35, 0.1);
  for (let x = 1.7; x < width - 4; x += 1.2) {
    for (const v of [1, 2.2]) patch(kit, DEEP, face, x, v, x + 0.85, v + 0.85, 0.16);
  }
  for (const [odd, period] of [
    [0, 1.5],
    [1, 2.2],
  ] as const) {
    winking(kit, period, (lamps) => {
      for (let x = 1.7 + odd * 1.2; x < width - 4; x += 2.4)
        dot(lamps, light!, face, x + 0.42, 3.3, 0.18, 0.18, "glow");
    });
  }
  screen(kit, face, width - 3.6, 1.2, width - 1.7, height - 0.7, accent!, light!, false);
  for (const x of [0.55, width - 0.8]) handle(kit, face, x, 1, x + 0.25, height - 0.6);
  patch(kit, accent!, top(height), 0.9, 0.9, 2.2, z - 0.5, 0.08);
  slots(kit, top(height), 4, 1.2, width - 4, z - 1.2, 4);
};

/** A walk-through gate: two pillars, a lit lintel and an arrow through the way. */
export const gateway: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  shadow(kit, 0.2, 0.2, width - 0.2, depth - 0.2);
  for (const x of [0.2, width - 2.4]) {
    kit.box(DARK, [x, 0, 0.2], [x + 2.2, 0.8, depth - 0.2], { bevel: 0.2 });
    kit.box(body!, [x + 0.1, 0.7, 0.4], [x + 2.1, height - 2.2, depth - 0.4], { bevel: 0.4 });
    patch(kit, accent!, front(depth - 0.4), x + 0.75, 1.8, x + 1.45, height - 3.4, 0.14);
  }
  winking(kit, 2.5, (lamps) => {
    for (const x of [0.2, width - 2.4])
      dot(lamps, light!, front(depth - 0.4), x + 1.1, height - 2.9, 0.33, 0.14, "glow");
  });
  kit.box(body!, [0.2, height - 2.4, 0.3], [width - 0.2, height, depth - 0.3], { bevel: 0.6 });
  screen(kit, front(depth - 0.3), 2.6, height - 1.9, width - 2.6, height - 0.55, accent!, light!, false);
  kit.box(STONE, [2.2, 0, 1], [width - 2.2, 0.25, depth - 1], { bevel: 0.08 });
  const [c, y, z] = [width / 2, 3.9, depth / 2];
  kit.animate(
    "slide",
    [0, 0, 0],
    (arrow) => {
      soft(
        arrow,
        accent!,
        [
          [c - 2.4, y - 0.45],
          [c, y - 0.45],
          [c, y - 1.3],
          [c + 1.8, y],
          [c, y + 1.3],
          [c, y + 0.45],
          [c - 2.4, y + 0.45],
        ],
        z - 0.3,
        z + 0.3,
        0.1,
      );
    },
    { period: 2, by: [0.9, 0, 0] },
  );
};

/** A directory terminal: a screen of names beside a globe. */
export const dns: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  feet(kit, 0.2, 0.2, width - 0.2, depth - 0.2);
  const deck = 3;
  kit.box(body!, [0.2, FOOT, 0.2], [width - 0.2, deck, depth - 0.2], { bevel: 0.45 });
  patch(kit, STONE, front(depth - 0.2), 0.9, 1, width - 0.9, 2.5, 0.08);
  handle(kit, front(depth - 0.2), 3.5, 1.9, width - 3.5, 2.15);
  winking(kit, 2, (lamp) => dot(lamp, light!, front(depth - 0.1), 1.6, 1.75, 0.3, 0.12, "glow"));
  // The list.
  kit.box(body!, [0.6, deck - 0.1, 0.7], [4.6, height - 1.4, 1.9], { bevel: 0.3 });
  const face = front(1.9);
  patch(kit, DEEP, face, 1, deck + 0.4, 4.2, height - 1.9, 0.12);
  kit.animate(
    "slide",
    [0, 0, 0],
    (names) => {
      for (let v = deck + 0.6; v < height - 3.3; v += 1) {
        patch(names, light!, face, 1.4, v, 1.8, v + 0.4, 0.16, "glow");
        patch(names, PALE, face, 2.1, v, 3.8, v + 0.4, 0.16, "glow");
      }
    },
    { period: 2, by: [0, 1, 0] },
  );
  // The globe.
  const [x, y, z, r] = [width - 2.8, deck + 3.4, depth / 2, 2];
  drum(kit, DARK, x, z, 1.3, deck - 0.1, deck + 0.5, 0.15);
  kit.cylinder(TAUPE, [x, deck + 1, z], 0.3, 1.4);
  kit.sphere(accent!, [x, y, z], r, { detail: 8, scale: [1, 1, 0.75] });
  const meridian = (turn: number) =>
    Array.from({ length: 33 }, (_, i) => {
      const a = (i / 32) * Math.PI * 2;
      return [
        x + Math.cos(a) * r * Math.sin(turn),
        y + Math.sin(a) * r,
        z + Math.cos(a) * r * Math.cos(turn) * 0.75,
      ] as const;
    });
  for (const turn of [0.2, 1.4]) kit.tube(CASE, meridian(turn), 0.09);
  for (const lift of [-1, 0, 1]) {
    const round = Math.sqrt(r * r - lift * lift);
    kit.tube(
      CASE,
      Array.from(
        { length: 33 },
        (_, i) =>
          [
            x + Math.cos((i / 16) * Math.PI) * round,
            y + lift,
            z + Math.sin((i / 16) * Math.PI) * round * 0.75,
          ] as const,
      ),
      0.09,
    );
  }
  drum(kit, TAUPE, x, z, 0.4, y + r - 0.1, y + r + 0.4, 0.15);
};

/** A hub with a beacon mast, wired to four small caches round it. */
export const cdn: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [x, z] = [width / 2, depth / 2];
  shadow(kit, x - 3, z - 3, x + 3, z + 3, 3);
  drum(kit, DARK, x, z, 3, 0, 0.6);
  drum(kit, body!, x, z, 2.8, 0.55, 3.2, 0.7);
  drum(kit, accent!, x, z, 1.8, 3.1, 3.7, 0.2);
  drum(kit, body!, x, z, 0.75, 3.6, height - 2.4, 0.3);
  kit.sphere(accent!, [x, height - 1.6, z], 1.35, { detail: 8 });
  kit.torus(CASE, [x, height - 1.6, z], 1.4, 0.12);
  winking(kit, 1.8, (lamps) => {
    dot(lamps, light!, top(height - 0.5), x, z, 0.4, 0.4, "glow");
    dot(lamps, light!, front(z + 2.75), x, 1.9, 0.38, 0.2, "glow");
  });
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ] as const) {
    const [px, pz] = [x + sx * 4.5, z + sz * 4.5];
    kit.tube(
      TAUPE,
      [
        [x + sx * 1.8, 0.9, z + sz * 1.8],
        [px, 0.9, pz],
      ],
      0.28,
    );
    shadow(kit, px - 1.5, pz - 1.5, px + 1.5, pz + 1.5, 0.6);
    kit.box(body!, [px - 1.5, 0.2, pz - 1.5], [px + 1.5, 2.6, pz + 1.5], { bevel: 0.45 });
    kit.box(accent!, [px - 1.1, 2.5, pz - 1.1], [px + 1.1, 2.9, pz + 1.1], { bevel: 0.15 });
    patch(kit, DEEP, front(pz + 1.5), px - 1, 0.9, px + 0.4, 1.8, 0.1);
  }
  winking(kit, 2.6, (lamps) => {
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ] as const)
      dot(lamps, light!, front(z + sz * 4.5 + 1.5), x + sx * 4.5 + 0.9, 1.35, 0.26, 0.14, "glow");
  });
};

/** A cloud moulded as a casing, on two slim legs over a plinth. */
export const cloud: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  feet(kit, 2, 0.4, width - 2, depth - 0.4);
  kit.box(STONE, [2, FOOT, 0.4], [width - 2, 1.5, depth - 0.4], { bevel: 0.35 });
  patch(kit, accent!, front(depth - 0.4), 3, 0.75, width - 6, 1.2, 0.08);
  for (let i = 0; i < 3; i++)
    dot(kit, i ? DARK : light!, front(depth - 0.4), width - 4.8 + i * 0.8, 1, 0.22, 0.16, i ? "solid" : "glow");
  for (const x of [5, width - 6])
    kit.box(TAUPE, [x, 1.4, depth / 2 - 0.4], [x + 1, 4, depth / 2 + 0.4], { bevel: 0.2 });
  kit.animate(
    "bob",
    [width / 2, 6, depth / 2],
    (puff) => {
      /** Circles whose arcs make the outline: `[x, y, radius, from, to]` in degrees. */
      const puffs = [
        [3.2, 6.1, 2.8, 270, 90],
        [6.6, 8.4, 3.2, 160, 50],
        [11, 7.6, 3, 110, 10],
        [13, 5.8, 2.5, 60, -90],
      ] as const;
      const outline = puffs.flatMap(([cx, cy, r, from, to]) => {
        const start = from === 270 ? 270 : from;
        const span = (((start - to) % 360) + 360) % 360;
        return Array.from({ length: 13 }, (_, i): [number, number] => {
          const a = ((start - (span * i) / 12) * Math.PI) / 180;
          return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
        });
      });
      soft(puff, body!, outline, 0.5, depth - 0.5, 0.7);
      const face = front(depth - 0.5);
      soft(puff, accent!, rounded(5, 4.6, 11.4, 7.4, 0.6), depth - 0.65, depth - 0.3, 0.1);
      for (const v of [5.3, 6.3]) {
        patch(puff, CASE, face, 5.8, v, 9.2, v + 0.4, 0.3);
        dot(puff, light!, face, 10.4, v + 0.2, 0.26, 0.34, "glow");
      }
    },
    { period: 5 },
  );
};
