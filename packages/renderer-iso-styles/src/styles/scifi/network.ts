/** Load balancer, firewall, router, switch, gateway, DNS, CDN and cloud. */
import type { Point } from "../../kit.ts";
import type { Model } from "../../style.ts";
import {
  aerial,
  AMBER,
  bolts,
  casing,
  CREAM,
  DARK,
  disc,
  front,
  GREEN,
  grille,
  hose,
  keys,
  leds,
  MECH,
  mech,
  plate,
  RED,
  scan,
  SCREEN,
  screen,
  seam,
  shade,
  side,
  skid,
  STEEL,
  sticker,
  stroke,
  top,
} from "./parts.ts";

/** A dispatcher's console, hosed out to three little receivers. */
export const loadBalancer: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  skid(kit, 0, 0, width, depth, body);
  const cz = depth / 2;
  [2.1, cz, depth - 2.1].forEach((z, i) => {
    hose(
      kit,
      [
        [5, 2.4 + i * 0.3, cz],
        [6.6, 1.8, cz + (z - cz) * 0.3],
        [8, 1.7, z],
        [9.4, 2.2, z],
      ],
      0.3,
      i === 1 ? shade(RED) : DARK,
    );
    casing(kit, accent!, [9.2, 1.3, z - 1.35], [width - 0.7, 3.4, z + 1.35], 0.45);
    casing(kit, body!, [9.6, 3.35, z - 0.95], [width - 1.1, 3.8, z + 0.95], 0.3);
    leds(kit, top(3.8), 10.1, z - 0.15, 4, 0.5, 0.3, i === 1 ? 2.2 : 0);
    screen(kit, side(width - 0.7), -z - 0.9, 1.8, -z + 0.9, 3.1);
  });
  casing(kit, accent!, [0.8, 1.3, cz - 2.8], [5.2, 3.2, cz + 2.8], 0.6);
  keys(kit, top(3.2), 1.4, cz + 1, 6, 3, 0.52);
  kit.animate("blink", [0, 0, 0], (button) => disc(button, RED, top(3.2), 4.8, cz + 1.9, 0.45, 0.4, true), {
    period: 1.5,
  });
  casing(kit, body!, [0.9, 3.1, cz - 2.6], [5.1, height, cz + 0.6], 0.7, "z");
  const face = front(cz + 0.6);
  screen(kit, face, 1.3, 3.5, 4.7, height - 0.4);
  scan(kit, face, 1.3, 3.5, 4.7, height - 0.4);
  stroke(
    kit,
    face,
    [
      [1.9, 5],
      [2.8, 5],
      [3.9, 6],
    ],
    0.26,
  );
  stroke(
    kit,
    face,
    [
      [2.8, 5],
      [3.9, 4.2],
    ],
    0.26,
  );
  grille(kit, side(5.1), -cz, 3.8, -cz + 2.2, height - 0.7);
  grille(kit, front(cz + 2.8), 1.4, 1.6, 4.6, 2.8);
};

/** A blast shield of armour plates, with a scanner eye and hazard trim. */
export const firewall: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  casing(kit, DARK, [0, 0, 0], [width, 1, depth], 0.4);
  const z1 = depth - 0.4;
  mech(kit, [0.6, 1, 0.4], [width - 0.6, 2.2, depth]);
  for (let i = 0; i < 3; i++) {
    const [x0, x1] = [0.2 + i * 3.55, 0.2 + i * 3.55 + 3.45];
    const high = i === 1 ? height - 0.4 : height - 1;
    casing(kit, body!, [x0, 2, 0.3], [x1, high, z1], 0.7, "z");
    casing(kit, accent!, [x0 + 0.3, high - 0.25, 0.5], [x1 - 0.3, high + 0.35, z1 - 0.2], 0.25);
    bolts(kit, front(z1), x0, 2, x1, high);
    seam(kit, front(z1), x0 + 0.2, x1 - 0.2, 3.1);
    for (let k = 0; k < 4; k++)
      plate(kit, k % 2 ? DARK : AMBER, front(z1), x0 + 0.55 + k * 0.6, 2.3, x0 + 1.15 + k * 0.6, 2.8, 0.12);
    if (i !== 1) {
      grille(kit, front(z1), x0 + 0.6, 3.9, x1 - 0.6, 5.4);
      sticker(kit, front(z1), x0 + 0.8, 5.8, x1 - 0.8, 6.9);
    }
  }
  const face = front(z1);
  disc(kit, DARK, face, width / 2, 6, 1.35, 0.35);
  kit.animate(
    "throb",
    face.at(width / 2, 6, 0.3),
    (eye) => {
      disc(eye, light!, face, width / 2, 6, 0.95, 0.5, true);
      disc(eye, CREAM, face, width / 2 - 0.25, 6.3, 0.28, 0.6, true);
    },
    { period: 2 },
  );
  leds(kit, face, width / 2 - 0.85, 3.8, 4, 0.5, 0.3, 1.5);
  aerial(kit, width / 2, height - 0.1, depth / 2, 1.2);
};

/** A transmitter box: two aerials and a dish over a faceplate of ports. */
export const router: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const z1 = depth - 0.4;
  casing(kit, DARK, [0.6, 0, 0.8], [width - 0.6, 0.8, depth - 0.7], 0.4);
  casing(kit, body!, [0.2, 0.7, 0.4], [width - 0.2, 4, z1], 1);
  casing(kit, accent!, [0.7, 3.9, 0.9], [width - 0.7, 4.6, z1 - 0.5], 0.8);
  const face = front(z1);
  screen(kit, face, 1.1, 1.5, 4.2, 3.4);
  for (let i = 0; i < 4; i++) plate(kit, DARK, face, 4.8 + i, 1.4, 5.5 + i, 2.1, 0.12);
  leds(kit, face, 4.9, 2.8, 8, 0.52, 0.3, 1.5);
  scan(kit, face, 1.1, 1.5, 4.2, 3.4);
  grille(kit, side(width - 0.2), -z1 + 0.8, 1.4, -1.2, 3.3);
  keys(kit, top(4.6), 1.3, 2.9, 4, 2);
  grille(kit, top(4.6), 6.4, 1.6, 8.6, 3.9);
  for (const x of [1.3, width - 1.3]) aerial(kit, x, 4.4, 1.4, height - 4.8, RED, false);
  kit.animate(
    "blink",
    [0, 0, 0],
    (beads) => {
      for (const x of [1.3, width - 1.3])
        beads.sphere(RED, [x, height - 0.4, 1.4], 0.42, { surface: "glow", detail: 1, edges: false });
    },
    { period: 2.2 },
  );
  kit.cylinder(STEEL, [width / 2, 5.3, 2], 0.25, 1.4, { sides: 8 });
  kit.lathe(
    accent!,
    [width / 2, 5.6, 2],
    [
      [0, 0.3],
      [0.9, 0.55],
      [1.7, 1.3],
      [1.55, 1.4],
      [0.85, 0.8],
      [0, 0.6],
    ],
    { sides: 16 },
  );
  kit.sphere(light!, [width / 2, 7.2, 2], 0.35, { surface: "glow", detail: 1, edges: false });
};

/** A long patch unit: two banks of ports, with leads looped between them. */
export const networkSwitch: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const z1 = depth - 0.6;
  casing(kit, DARK, [0.8, 0, 0.8], [width - 0.8, 0.6, z1 - 0.2], 0.3);
  casing(kit, body!, [0.3, 0.5, 0.4], [width - 0.3, height, z1], 0.5);
  for (const x of [0, width - 0.9]) casing(kit, accent!, [x, 0.3, 0.2], [x + 0.9, height + 0.15, z1 + 0.2], 0.35);
  const face = front(z1);
  plate(kit, DARK, face, 1.2, 0.8, 10.4, height - 0.4, 0.1, false, true);
  for (let i = 0; i < 10; i++) {
    for (const y of [1, 2.3]) {
      plate(kit, STEEL, face, 1.45 + i * 0.9, y, 2.1 + i * 0.9, y + 0.65, 0.15);
    }
  }
  for (const odd of [0, 1]) {
    kit.animate(
      "blink",
      [0, 0, 0],
      (lamps) => {
        for (let i = 0; i < 10; i++) {
          for (const [row, y] of [1, 2.3].entries()) {
            if ((i + row) % 2 === odd)
              plate(
                lamps,
                (i + y) % 3 < 1 ? RED : GREEN,
                face,
                1.6 + i * 0.9,
                y + 0.78,
                1.95 + i * 0.9,
                y + 1.02,
                0.18,
                true,
              );
          }
        }
      },
      { period: odd ? 2.3 : 1.5 },
    );
  }
  screen(kit, face, 10.7, 1.2, 12.8, height - 0.6);
  scan(kit, face, 10.7, 1.2, 12.8, height - 0.6);
  const colours = [light!, RED, AMBER];
  for (const [i, [a, b]] of (
    [
      [2.7, 5.4],
      [4.5, 8.1],
      [7.2, 9.9],
    ] as const
  ).entries()) {
    kit.tube(
      colours[i]!,
      [
        [a, 1.3, z1],
        [a, 0.9, depth - 0.1],
        [(a + b) / 2, 0.25, depth + 0.2],
        [b, 0.9, depth - 0.1],
        [b, 1.3, z1],
      ],
      0.16,
    );
  }
  grille(kit, top(height), 1.6, 0.9, 6, z1 - 0.8);
  sticker(kit, top(height), 6.6, 1.2, 8.8, z1 - 1);
  keys(kit, top(height), 9.5, 1.8, 5, 3, 0.55);
};

/** An airlock: an arch of casings round a lit portal that shows the way through. */
export const gateway: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  skid(kit, 0, 0, width, depth, accent);
  const z1 = depth - 0.8;
  const cx = width / 2;
  for (const x of [0.4, width - 3]) {
    casing(kit, body!, [x, 1.3, 0.8], [x + 2.6, height - 2.4, z1], 0.5);
    const face = front(z1);
    grille(kit, face, x + 0.5, 2, x + 2.1, 3.6);
    keys(kit, face, x + 0.55, 4.2, 3, 3, 0.52);
    leds(kit, face, x + 0.7, 6.4, 3);
  }
  casing(kit, body!, [0.2, height - 2.7, 0.6], [width - 0.2, height - 0.3, z1 + 0.2], 1.1, "z");
  casing(kit, CREAM, [2.4, height - 0.5, 1], [width - 2.4, height, z1 - 0.2], 0.3);
  screen(kit, front(z1 + 0.2), 2.6, height - 2.3, width - 2.6, height - 0.7);
  scan(kit, front(z1 + 0.2), 2.6, height - 2.3, width - 2.6, height - 0.7, 2);
  plate(kit, DARK, front(2), 3, 1.4, width - 3, height - 2.7, 0.1);
  plate(kit, light!, front(2.1), 3.35, 1.7, width - 3.35, height - 3, 0.1, true);
  const arrow: [number, number][] = [
    [cx - 1.2, 3.6],
    [cx + 0.1, 3.6],
    [cx + 0.1, 3],
    [cx + 1.3, 4.3],
    [cx + 0.1, 5.6],
    [cx + 0.1, 5],
    [cx - 1.2, 5],
  ];
  kit.animate("throb", [cx, 4.3, 2.4], (way) => way.slab(CREAM, arrow, 2.2, 2.6), { period: 1.8 });
  kit.animate("blink", [0, 0, 0], (lamps) => {
    disc(lamps, RED, top(height), 1.4, depth / 2, 0.5, 0.35, true);
    disc(lamps, GREEN, top(height - 0.3), width - 1.2, depth / 2, 0.5, 0.35, true);
  });
  hose(
    kit,
    [
      [width - 0.5, height - 2.6, 1.5],
      [width + 0.2, 4, 1.5],
      [width - 0.5, 1.6, 1.8],
    ],
    0.25,
  );
};

/** A directory mast: lit name boards pointing both ways from a terminal. */
export const dns: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const cx = width / 2;
  skid(kit, cx - 3, 0, cx + 3, depth, accent);
  kit.box(MECH, [cx - 0.55, 1.4, 0.6], [cx + 0.55, height - 0.8, 1.7]);
  for (let y = 2; y < height - 1; y += 1) plate(kit, STEEL, front(1.7), cx - 0.35, y, cx + 0.35, y + 0.25);
  const board = (y: number, way: 1 | -1) => {
    const x = (at: number) => cx + at * way;
    const outline: [number, number][] = [
      [x(-3.2), y],
      [x(3.6), y],
      [x(4.9), y + 1.4],
      [x(3.6), y + 2.8],
      [x(-3.2), y + 2.8],
    ];
    kit.slab(body!, way > 0 ? outline : outline.reverse(), 1.1, 2.2);
    const face = front(2.2);
    screen(kit, face, Math.min(x(-2.6), x(2.6)), y + 0.4, Math.max(x(-2.6), x(2.6)), y + 2.4);
    kit.animate("blink", [0, 0, 0], (lamp) => disc(lamp, light!, face, x(3.6), y + 1.4, 0.55, 0.35, true), {
      period: way > 0 ? 1.5 : 2.4,
    });
  };
  board(height - 3.6, 1);
  board(height - 7, -1);
  casing(kit, body!, [cx - 1.8, 1.3, 0.5], [cx + 1.8, 3.4, depth - 0.2], 0.4);
  keys(kit, front(depth - 0.2), cx - 1.3, 1.8, 5, 2, 0.52);
  aerial(kit, cx, height - 0.9, 1.2, 0.9);
};

/** A globe on a projector, hosed to a cache box at each corner. */
export const cdn: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [cx, cz] = [width / 2, depth / 2];
  casing(kit, DARK, [1.6, 0, 1.6], [width - 1.6, 0.6, depth - 1.6], 2);
  for (const x of [0.1, width - 3.5]) {
    for (const z of [0.1, depth - 3.5]) {
      hose(
        kit,
        [
          [cx, 1.2, cz],
          [(cx + x + 1.7) / 2, 0.7, (cz + z + 1.7) / 2],
          [x + 1.7, 1, z + 1.7],
        ],
        0.3,
      );
      casing(kit, accent!, [x, 0, z], [x + 3.4, 2.2, z + 3.4], 0.6);
      casing(kit, body!, [x + 0.45, 2.15, z + 0.45], [x + 2.95, 2.6, z + 2.95], 0.4);
      grille(kit, top(2.6), x + 0.9, z + 0.9, x + 2.5, z + 2.5);
      screen(kit, front(z + 3.4), x + 0.5, 0.5, x + 2.9, 1.7);
      leds(kit, side(x + 3.4), -z - 2.7, 1.2, 4);
    }
  }
  casing(kit, body!, [cx - 2.2, 0.4, cz - 2.2], [cx + 2.2, 2.8, cz + 2.2], 1);
  screen(kit, front(cz + 2.2), cx - 1.2, 0.9, cx + 1.2, 2.3);
  scan(kit, front(cz + 2.2), cx - 1.2, 0.9, cx + 1.2, 2.3, 2);
  const [r, y] = [3.9, height - 4];
  kit.cylinder(MECH, [cx, 3.2, cz], 1.3, 1, { sides: 14 });
  kit.sphere(SCREEN, [cx, y, cz], r, { detail: 4, edges: false, fade: { colour: "#6fb1b5", along: [-1, -1, -1] } });
  const ring = (lift: number) => kit.torus(MECH, [cx, y + lift * r, cz], Math.sqrt(1 - lift * lift) * r + 0.02, 0.09);
  for (const lift of [-0.5, 0.5]) ring(lift);
  kit.torus(accent!, [cx, y, cz], r + 0.45, 0.35);
  // The meridians and what orbits them go round together.
  kit.animate(
    "spin",
    [cx, y, cz],
    (globe) => {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.4;
        globe.sphere(i % 3 ? light! : RED, [cx + Math.cos(a) * (r + 0.5), y + 0.2, cz + Math.sin(a) * (r + 0.5)], 0.4, {
          surface: "glow",
          detail: 1,
          edges: false,
        });
      }
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 4 + 0.2;
        globe.line(
          Array.from({ length: 33 }, (_, k): Point => {
            const b = (k / 32) * Math.PI * 2;
            const out = Math.sin(b) * (r + 0.05);
            return [cx + Math.cos(a) * out, y + Math.cos(b) * (r + 0.05), cz + Math.sin(a) * out];
          }),
        );
      }
    },
    { period: 6 },
  );
  aerial(kit, cx, y + r - 0.1, cz, 0.9);
};

/** A cloud-shaped orbital module, held up over its ground station. */
export const cloud: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const cx = width / 2;
  skid(kit, 3, 0, width - 3, depth, accent);
  mech(kit, [cx - 2, 1.4, 1.2], [cx + 2, 2.8, depth - 0.8]);
  for (const x of [cx - 3, cx + 3])
    hose(
      kit,
      [
        [x, 1.4, depth - 1.2],
        [x + (x < cx ? -1 : 1), 2.4, depth - 1],
        [x, 3.6, depth - 1.6],
      ],
      0.35,
    );
  /** The bumps along the top, each an arc of a circle: centre, radius, from and to in degrees. */
  const bumps = [
    [12.9, 5.7, 2.9, -90, 75],
    [9.4, 7.6, 4.1, 20, 125],
    [4.6, 6.8, 3, 60, 185],
    [2.9, 5, 2.7, 140, 270],
  ] as const;
  const outline = bumps.flatMap(([x, y, r, from, to]) =>
    Array.from({ length: 9 }, (_, i): [number, number] => {
      const a = ((from + ((to - from) * i) / 8) * Math.PI) / 180;
      return [x + Math.cos(a) * r, Math.min(height, y + Math.sin(a) * r)];
    }),
  );
  kit.animate(
    "bob",
    [0, 0, 0],
    (module) => {
      module.slab(body!, outline, 0.9, depth - 0.9, { fade: { colour: shade(body!), along: [0, -1, 0] } });
      casing(module, accent!, [1.2, 3.6, 0.6], [width - 1.2, 4.7, depth - 0.6], 0.5);
      const z = depth - 0.9;
      casing(module, accent!, [3.8, 5.1, z - 0.3], [12.2, 8.9, z + 0.25], 0.8, "z");
      const face = front(z + 0.25);
      screen(module, face, 4.3, 5.5, 8.8, 8.5);
      keys(module, face, 9.4, 5.7, 4, 4, 0.55);
      leds(module, front(depth - 0.6), 2.4, 4, 6);
      grille(module, front(depth - 0.6), 9, 3.8, 13, 4.5);
      disc(module, DARK, front(z), 2.6, 6, 0.8, 0.2);
      disc(module, light!, front(z), 2.6, 6, 0.5, 0.35, true);
      disc(module, RED, front(z), 13.6, 5.9, 0.55, 0.3, true);
      for (const x of [6.8, 9, 11.2])
        stroke(
          module,
          front(z),
          [
            [x, 9.3],
            [x, 10.2],
            [x + 0.9, 10.7],
          ],
          0.04,
        );
      aerial(module, 4.4, 9, depth / 2, height - 9);
    },
    { period: 4 },
  );
};
