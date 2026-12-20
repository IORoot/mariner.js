/** Server, VM, container and function. */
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

/** A tall rack: drive sleds down the front, a service panel and hoses down the side. */
export const server: Model = (kit, { body, accent }, _theme, { width, depth, height }) => {
  skid(kit, 0, 0, width, depth, body);
  const [x1, z1] = [width - 0.45, depth - 0.7];
  casing(kit, body!, [0.35, 1.3, 0.4], [x1, height - 0.9, z1], 0.5);
  casing(kit, accent!, [0.15, height - 1.1, 0.2], [x1 + 0.2, height, z1 + 0.25], 0.8);
  grille(kit, top(height), 0.9, 1, width - 1.1, depth - 1.9);
  const face = front(z1);
  plate(kit, DARK, face, 0.7, 1.7, width - 0.8, height - 1.4, 0.08, false, true);
  for (let y = 2, i = 0; y < height - 2.6; y += 0.9, i++) {
    plate(kit, i % 3 === 2 ? accent! : STEEL, face, 0.9, y, width - 1, y + 0.68, 0.2);
    plate(kit, DARK, face, 1.2, y + 0.26, 2.5, y + 0.44, 0.23);
  }
  for (const odd of [0, 1]) {
    kit.animate(
      "blink",
      [0, 0, 0],
      (lamps) => {
        for (let y = 2, i = 0; y < height - 2.6; y += 0.9, i++) {
          if (i % 2 === odd)
            plate(lamps, i % 4 === 1 ? RED : GREEN, face, width - 1.6, y + 0.2, width - 1.25, y + 0.48, 0.24, true);
        }
      },
      { period: odd ? 2.3 : 1.5 },
    );
  }
  screen(kit, face, 0.9, height - 2.6, width - 1, height - 1.5);
  scan(kit, face, 0.9, height - 2.6, width - 1, height - 1.5, 2);
  const flank = side(x1);
  sticker(kit, flank, -z1 + 0.6, height - 3, -1.2, height - 1.6);
  grille(kit, flank, -z1 + 0.5, 2, -2.6, height - 3.4);
  keys(kit, flank, -2, 3, 2, 3, 0.45);
  seam(kit, flank, -z1 + 0.3, -0.7, height - 3.4);
  hose(kit, [
    [x1, height - 3.6, 1],
    [width + 0.1, height - 4.5, 1.2],
    [width - 0.1, 2, 2.2],
    [x1, 1.6, 2.4],
  ]);
};

/** A machine in a cradle: a small console held inside a frame of struts. */
export const vm: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  skid(kit, 0, 0, width, depth, body);
  const posts = [
    [0.8, 0.8],
    [width - 0.8, 0.8],
    [0.8, depth - 0.8],
    [width - 0.8, depth - 0.8],
  ] as const;
  for (const [x, z] of posts) {
    casing(kit, body!, [x - 0.45, 1.3, z - 0.45], [x + 0.45, height - 0.5, z + 0.45], 0.25);
  }
  kit.animate("blink", [0, 0, 0], (lamps) => {
    for (const [x, z] of posts)
      plate(lamps, RED, front(z + 0.45), x - 0.2, height - 2.2, x + 0.2, height - 1.8, 0.1, true);
  });
  const [a, b] = [0.3, height - 0.7];
  for (const z of [a, depth - 1.3]) casing(kit, accent!, [a, b, z], [width - a, height - 0.1, z + 1], 0.4);
  for (const x of [a, width - 1.3]) casing(kit, accent!, [x, b - 0.05, 1.2], [x + 1, height - 0.15, depth - 1.2], 0.4);
  // The guest, slung in the middle.
  mech(kit, [2.6, 1.4, 2.4], [width - 2, 2.6, depth - 1.6]);
  kit.animate(
    "bob",
    [0, 0, 0],
    (guest) => {
      casing(guest, light!, [2, 2.5, 1.9], [width - 2, height - 2, depth - 1.9], 0.7);
      casing(guest, accent!, [2.4, height - 2.05, 2.3], [width - 2.4, height - 1.65, depth - 2.3], 0.4);
      const face = front(depth - 1.9);
      screen(guest, face, 2.45, 3.6, width - 2.45, height - 2.25);
      leds(guest, face, 2.8, 2.9, 4);
      grille(guest, side(width - 2), -depth + 2.6, 3, -2.6, height - 2.4);
    },
    { period: 3.5 },
  );
  for (const x of [2.8, width - 2.8])
    hose(
      kit,
      [
        [x, height - 1.7, 3],
        [x, height - 0.9, 1.8],
        [x, height - 0.6, 0.9],
      ],
      0.18,
    );
};

/** A shipping pod: ribbed hull, cream end frames, a lock panel on its long side. */
export const container: Model = (kit, { body, accent }, _theme, { width, depth, height }) => {
  casing(kit, DARK, [0.6, 0, 0.6], [width - 0.6, 0.6, depth - 0.6], 0.3);
  const z1 = depth - 0.35;
  casing(kit, body!, [0.6, 0.5, 0.35], [width - 0.6, height - 0.3, z1], 0.5, "x");
  for (const x of [0, width - 1]) {
    casing(kit, accent!, [x, 0.2, 0], [x + 1, height, depth], 0.55, "x");
    for (const y of [0.9, height - 0.9]) plate(kit, DARK, front(depth), x + 0.3, y - 0.2, x + 0.7, y + 0.2);
  }
  const face = front(z1);
  for (let x = 1.3; x < 3.6; x += 0.75) plate(kit, shade(body!), face, x, 0.9, x + 0.35, height - 0.8, 0.18);
  casing(kit, CREAM, [3.9, 1, z1 - 0.2], [width - 1.4, height - 0.7, z1 + 0.15], 0.3, "z");
  const panel = front(z1 + 0.15);
  screen(kit, panel, 4.15, 2.2, 6.3, 4);
  keys(kit, panel, 6.75, 2.3, 3, 3, 0.45);
  scan(kit, panel, 4.15, 2.2, 6.3, 4);
  leds(kit, panel, 4.3, 1.45, 4);
  stroke(
    kit,
    panel,
    [
      [6.6, 1.4],
      [8.4, 1.4],
    ],
    0.04,
  );
  for (let x = 1.4; x < width - 1.6; x += 1.1) plate(kit, STEEL, top(height - 0.3), x, 0.9, x + 0.5, depth - 0.9, 0.2);
  casing(kit, accent!, [3.4, height - 0.3, 1.5], [6.6, height + 0.1, depth - 1.5], 0.3);
  leds(kit, top(height + 0.1), 3.9, 2.3, 5, 0.5, 0.3, 1.5);
  const end = side(width);
  plate(kit, DARK, end, -depth + 1, 1.2, -1, height - 0.9, 0.1);
  for (const u of [-3.4, -1.9]) plate(kit, STEEL, end, u, 1.3, u + 0.25, height - 1, 0.25);
  disc(kit, RED, end, -depth / 2, height / 2 + 0.2, 0.45, 0.35);
};

/** A great lambda cast in hull plate, powered from the console at its foot. */
export const lambda: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  skid(kit, 0, 0, width, depth, accent);
  const glyph: [number, number][] = [
    [0.5, 1.4],
    [3.3, 1.4],
    [5.1, 5.3],
    [6.6, 1.4],
    [9.6, 1.4],
    [6, height - 1],
    [5.2, height],
    [2.3, height],
    [2.3, height - 2],
    [3.8, height - 2],
    [4.3, height - 3.2],
  ];
  kit.slab(body!, glyph, 0.55, 1.9);
  const face = front(1.9);
  // A lead down the long stroke only, so that the letter stays a lambda.
  const [a, b] = [
    [3.6, height - 1.3],
    [8, 2],
  ] as const;
  kit.tube(DARK, [face.at(a[0], a[1], 0.12), face.at(b[0], b[1], 0.12)], 0.3);
  // Charges run down the lead, each to where the next one started.
  kit.animate(
    "slide",
    [0, 0, 0],
    (charges) => {
      for (const t of [0.05, 0.35, 0.65])
        charges.sphere(light!, face.at(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0.3), 0.38, {
          surface: "glow",
          detail: 1,
          edges: false,
        });
    },
    { period: 1.5, by: [(b[0] - a[0]) * 0.3, (b[1] - a[1]) * 0.3, 0] },
  );
  leds(kit, face, 2.8, height - 0.9, 3);
  bolts(kit, face, 0.6, 1.4, 3.2, 2.8, 0.3);
  casing(kit, accent!, [6.6, 1.3, 1.6], [9.6, 2.9, depth - 0.1], 0.4);
  screen(kit, front(depth - 0.1), 6.9, 1.5, 9.3, 2.75);
  disc(kit, AMBER, top(2.9), 7.3, 2.4, 0.3, 0.2, true);
  disc(kit, MECH, top(2.9), 8.7, 2.4, 0.35, 0.3);
  aerial(kit, width - 0.8, 1.3, 0.8, 4);
};
