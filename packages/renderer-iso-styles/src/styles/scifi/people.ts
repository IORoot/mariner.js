/** User, client, laptop and phone. */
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
  side,
  skid,
  STEEL,
  sticker,
  top,
} from "./parts.ts";

/** A crew member in a pressure suit: visored helmet, chest unit and pack. */
export const user: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const cx = width / 2;
  for (const x of [cx - 2.5, cx + 0.4]) {
    casing(kit, DARK, [x, 0, 1.3], [x + 2.1, 1.2, depth - 0.2], 0.6);
    casing(kit, body!, [x + 0.2, 1.1, 1.6], [x + 1.9, 2.8, depth - 1.6], 0.5);
  }
  casing(kit, MECH, [cx - 2.3, 2.6, 1.5], [cx + 2.3, 3.6, depth - 1.3], 0.5);
  casing(kit, body!, [cx - 2.8, 3.4, 1.3], [cx + 2.8, 7.2, depth - 1.1], 1);
  casing(kit, accent!, [cx - 2.4, 3.8, 0], [cx + 2.4, 7.6, 1.4], 0.6);
  const chest = front(depth - 1.1);
  casing(kit, accent!, [cx - 1.8, 4, depth - 1.4], [cx + 1.8, 6.4, depth - 0.7], 0.35, "z");
  screen(kit, front(depth - 0.7), cx - 1.5, 4.9, cx + 0.3, 6.1);
  keys(kit, front(depth - 0.7), cx + 0.6, 4.9, 2, 2, 0.48);
  leds(kit, front(depth - 0.7), cx - 1.2, 4.3, 5, 0.5, 0.3, 1.5);
  scan(kit, front(depth - 0.7), cx - 1.5, 4.9, cx + 0.3, 6.1);
  for (const x of [cx - 3.65, cx + 3.65]) {
    casing(kit, body!, [x - 0.8, 5.6, 1.8], [x + 0.8, 7.2, depth - 1.6], 0.6);
    casing(kit, MECH, [x - 0.55, 4.2, 2.2], [x + 0.55, 5.7, depth - 2], 0.4);
    casing(kit, accent!, [x - 0.7, 2.6, 2.1], [x + 0.7, 4.4, depth - 1.5], 0.5);
    disc(kit, DARK, front(depth - 1.5), x, 2.9, 0.45, 0.4);
  }
  hose(
    kit,
    [
      [cx - 1.2, 3.9, depth - 0.9],
      [cx - 2.6, 3.4, depth - 0.3],
      [cx - 2.3, 5, 0.8],
    ],
    0.22,
  );
  disc(kit, RED, chest, cx + 2.2, 4.1, 0.3, 0.25, true);
  kit.cylinder(DARK, [cx, 7.4, depth / 2], 1.7, 0.6, { sides: 16 });
  casing(kit, body!, [cx - 2.7, 7.6, 0.7], [cx + 2.7, height, depth - 0.7], 1.7, "z");
  const face = front(depth - 0.7);
  casing(kit, DARK, [cx - 2.1, 8.3, depth - 1], [cx + 2.1, height - 1.1, depth - 0.45], 1, "z");
  casing(kit, light!, [cx - 1.75, 8.6, depth - 0.8], [cx + 1.75, height - 1.4, depth - 0.3], 0.8, "z");
  plate(kit, CREAM, front(depth - 0.3), cx - 1.3, height - 2.2, cx - 0.2, height - 1.85, 0.05, true);
  disc(kit, accent!, side(cx + 2.7), -depth / 2, 10, 1.2, 0.45);
  disc(kit, RED, side(cx + 3.15), -depth / 2, 10, 0.5, 0.2, true);
  leds(kit, face, cx - 0.6, height - 0.75, 3);
  aerial(kit, cx - 2.4, 11, depth / 2, height - 11);
};

/** A workstation: a main screen and a side one over a sloped deck of keys. */
export const client: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  skid(kit, 0, 0, width, depth, body);
  mech(kit, [1.2, 1.4, 1], [width - 1.2, 3.2, 4]);
  casing(kit, body!, [0.4, 3.1, 1], [width - 0.4, 3.9, depth - 0.6], 0.5);
  const deck = top(3.9);
  keys(kit, deck, 1.1, 4.6, 8, 4, 0.55);
  keys(kit, deck, 6.2, 4.7, 3, 2, 0.6);
  disc(kit, RED, deck, 8.6, 6.4, 0.5, 0.35);
  plate(kit, light!, deck, 6.2, 6.2, 7.6, 6.8, 0.12, true);
  casing(kit, accent!, [0.2, 3.8, 0.6], [6.6, height, 2.6], 0.8, "z");
  const face = front(2.6);
  screen(kit, face, 0.8, 4.6, 6, height - 1.3);
  scan(kit, face, 0.8, 4.6, 6, height - 1.3);
  leds(kit, face, 1.2, height - 0.85, 4, 0.5, 0.3, 1.5);
  grille(kit, face, 3.8, height - 1.05, 5.8, height - 0.35);
  casing(kit, accent!, [6.7, 4.2, 1], [width - 0.1, height - 1.4, 2.8], 0.7, "z");
  screen(kit, front(2.8), 7.1, 4.8, width - 0.5, height - 2);
  scan(kit, front(2.8), 7.1, 4.8, width - 0.5, height - 2, 2.2);
  disc(kit, light!, top(height - 1.4), 8.3, 1.9, 0.5, 0.4, true);
  grille(kit, front(depth - 0.6), 0.9, 3.15, 3, 3.8);
  hose(
    kit,
    [
      [width - 0.5, height - 3, 1.6],
      [width + 0.2, 4, 2.6],
      [width - 0.6, 3.5, 4],
    ],
    0.25,
  );
  casing(kit, DARK, [3, 1.4, depth - 2], [7, 3.1, depth - 1], 0.4);
  leds(kit, front(depth - 1), 3.6, 2.2, 6);
};

/** A field terminal: armoured lid with corner bumpers over a full deck of keys. */
export const laptop: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  casing(kit, DARK, [0.4, 0, 1.2], [width - 0.4, 0.4, depth - 0.4], 0.5);
  casing(kit, body!, [0, 0.35, 0.8], [width, 1.6, depth], 0.8);
  const deck = top(1.6);
  keys(kit, deck, 0.9, 2.2, 13, 5, 0.62);
  plate(kit, DARK, deck, 3, 5.8, 6.4, 7.4, 0.08);
  plate(kit, STEEL, deck, 3.2, 6, 6.2, 7.2, 0.12);
  disc(kit, RED, deck, width - 1.3, 6.5, 0.45, 0.3);
  disc(kit, light!, deck, 1.3, 6.5, 0.45, 0.2, true);
  leds(kit, front(depth), 1.2, 0.75, 4, 0.5, 0.3, 1.5);
  grille(kit, front(depth), 5.6, 0.6, 8.8, 1.3);
  for (const x of [1.2, width - 2.8]) kit.cylinder(MECH, [x + 0.8, 1.6, 1.2], 0.4, 1.8, { axis: "x", sides: 8 });
  casing(kit, body!, [0, 1.5, 0], [width, height, 1.2], 0.9, "z");
  const face = front(1.2);
  screen(kit, face, 0.8, 2.3, width - 0.8, height - 0.8);
  scan(kit, face, 0.8, 2.3, width - 0.8, height - 0.8);
  for (const x of [0, width - 1.4])
    casing(kit, accent!, [x, height - 1.2, -0.05], [x + 1.4, height + 0.15, 1.4], 0.4, "z");
  bolts(kit, face, 0, 1.6, width, 3, 0.4);
  aerial(kit, width - 0.5, height - 2.5, 0.3, 2.6);
};

/** A hand radio: a tall screen, chunky keys, a stubby aerial and side grips. */
export const phone: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const z1 = depth - 0.2;
  casing(kit, body!, [0.3, 0, 0], [width - 0.3, height - 1, z1], 0.8, "z");
  for (const x of [0, width - 0.6]) {
    casing(kit, accent!, [x, 0.8, 0.1], [x + 0.6, 3.6, depth], 0.25, "z");
    casing(kit, DARK, [x, 5, 0.2], [x + 0.6, 7.6, z1], 0.25, "z");
  }
  const face = front(z1);
  screen(kit, face, 0.8, 4.4, width - 0.8, height - 2);
  scan(kit, face, 0.8, 4.4, width - 0.8, height - 2);
  keys(kit, face, 1.15, 1.3, 4, 4, 0.66);
  leds(kit, face, 2.2, 0.55, 4, 0.4, 0.3, 1.5);
  disc(kit, light!, face, 1.6, height - 1.5, 0.3, 0.2, true);
  plate(kit, DARK, face, 2.4, height - 1.65, 4.4, height - 1.35);
  seam(kit, side(width - 0.3), -z1, 0, 3.8);
  sticker(kit, side(width), -depth + 0.3, 1.4, -0.4, 3);
  plate(kit, AMBER, top(height - 1), 4, 0.5, 4.8, depth - 0.7, 0.3);
  kit.cylinder(DARK, [1.4, height - 0.7, depth / 2], 0.5, 0.8, { sides: 8 });
  aerial(kit, 1.4, height - 0.6, depth / 2, 1);
};
