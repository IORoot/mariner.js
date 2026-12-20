/** User, client, laptop and phone. */
import type { Kit } from "../../kit.ts";
import type { Model } from "../../style.ts";
import {
  casing,
  code,
  CREAM,
  disc,
  front,
  gauge,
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
  stroke,
  top,
  vents,
  wheel,
} from "./parts.ts";

/** A little person of casings: round head with headlamp eyes, a pack of a body and stubby boots. */
export const user: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const cx = width / 2;
  shadow(kit, 2, 1.4, width - 2, depth - 1, 1.8);
  for (const x of [cx - 2.4, cx + 0.5]) casing(kit, NAVY, [x, 0, 1.6], [x + 1.9, 1.5, depth - 0.3], 0.5);
  casing(kit, accent!, [cx - 2.8, 1.5, 1.3], [cx + 2.8, 6, depth - 1.1], 0.9);
  const chest = front(depth - 1.1);
  screen(kit, chest, cx - 1.6, 2.6, cx + 1.6, 4.6, light);
  code(kit, chest, "U-1", cx - 0.95, 3.15, 0.9, 0.26);
  for (const x of [cx - 3.55, cx + 3.55]) {
    casing(kit, SLATE, [x - 0.7, 2.6, 2.2], [x + 0.7, 5.6, depth - 2], 0.6);
    kit.sphere(NAVY, [x, 2.5, depth / 2 + 0.1], 0.7);
  }
  kit.cylinder(STEEL, [cx, 6.2, depth / 2], 1, 0.7);
  // The head nods along.
  kit.animate("bob", [cx, 9, depth / 2], (head) => nod(head, body!, accent!, width, depth, height), { period: 3 });
};

const nod = (kit: Kit, body: string, accent: string, width: number, depth: number, height: number) => {
  const cx = width / 2;
  casing(kit, body, [cx - 3.8, 6.4, 0.6], [cx + 3.8, height - 0.9, depth - 0.6], 1.8);
  const face = front(depth - 0.6);
  lamp(kit, face, cx - 1.6, 9.2, 1.05);
  lamp(kit, face, cx + 1.6, 9.2, 1.05);
  stroke(kit, face, [
    [cx - 0.8, 7.5],
    [cx - 0.3, 7.25],
    [cx + 0.3, 7.25],
    [cx + 0.8, 7.5],
  ]);
  disc(kit, ORANGE, side(cx + 3.8), -depth / 2, 9.2, 0.9, 0.35);
  disc(kit, ORANGE, side(cx - 4.1), -depth / 2, 9.2, 0.9, 0.35);
  casing(kit, accent, [cx - 2.4, height - 1, 1.3], [cx + 2.4, height - 0.2, depth - 1.3], 0.35);
};

/** A boxy desk monitor with its keyboard. */
export const client: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  shadow(kit, 0.6, 0.6, width - 0.6, depth - 0.6);
  casing(kit, accent!, [2.6, 0, 1], [width - 2.6, 0.9, 4.2], 0.3);
  kit.box(STEEL, [width / 2 - 0.8, 0.9, 1.8], [width / 2 + 0.8, 2.6, 3]);
  casing(kit, body!, [0.3, 2.4, 0.6], [width - 0.3, height, 3.8], 0.8);
  const face = front(3.8);
  screen(kit, face, 1, 4, width - 2.6, height - 0.7, light);
  kit.animate("blink", [3, 7, 4], (ok) => code(ok, face, "OK", 2.2, 6.4, 1.6, 0.26), { period: 3 });
  gauge(kit, face, 2.2, 4.8, 2.6, 0.9, 0.26);
  kit.animate("throb", face.at(width - 1.5, 7.8, 0.2), (power) => lamp(power, face, width - 1.5, 7.8, 0.65), {
    period: 2,
  });
  disc(kit, NAVY, face, width - 1.5, 5.6, 0.45, 0.25);
  code(kit, face, "73K", 1.2, 2.9, 0.7);
  vents(kit, side(width - 0.3), -2.9, 3.6, height - 1.4, 4);
  casing(kit, SLATE, [0.6, 0, 5], [width - 0.6, 0.9, depth - 0.3], 0.3);
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < 7; i++)
      plate(kit, i === 6 && row ? ORANGE : CREAM, top(0.9), 1.1 + i * 1.15, 5.3 + row, 1.9 + i * 1.15, 6 + row, 0.18);
};

/** A rugged field laptop: thick lid, bumpered corners. */
export const laptop: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  shadow(kit, 0.3, 0.3, width - 0.3, depth - 0.3);
  casing(kit, body!, [0.2, 0, 1], [width - 0.2, 1.4, depth - 0.2], 0.5);
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 7; i++)
      plate(kit, NAVY, top(1.4), 1.2 + i * 1.1, 2.4 + row * 0.95, 2 + i * 1.1, 3.1 + row * 0.95, 0.12);
  plate(kit, SLATE, top(1.4), 3.4, 5.5, width - 3.4, 7.2, 0.1);
  kit.animate("blink", [width - 1.3, 1.4, 6.4], (power) => disc(power, ORANGE, top(1.4), width - 1.3, 6.4, 0.45, 0.2), {
    period: 2,
  });
  casing(kit, body!, [0.2, 1.2, 0.2], [width - 0.2, height, 1.5], 0.5);
  const face = front(1.5);
  screen(kit, face, 0.9, 2.1, width - 0.9, height - 0.6, light);
  code(kit, face, "99%", 1.7, 4, 1.7, 0.26);
  gauge(kit, face, 5.6, 4, 2.7, 1.6, 0.26);
  for (const x of [0.2, width - 1.3])
    casing(kit, accent!, [x - 0.05, height - 1.1, 0.1], [x + 1.15, height + 0.1, 1.65], 0.3);
  vents(kit, front(depth - 0.2), 1, 0.35, 1.05, 5);
  code(kit, front(depth - 0.2), "LT-4", 6, 0.35, 0.75);
};

/** A chunky handset with a stubby aerial and big keys. */
export const phone: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  shadow(kit, 0.5, 0.2, width - 0.5, depth - 0.1, 1.2);
  casing(kit, body!, [0.3, 0, 0], [width - 0.3, height - 1.2, depth - 0.1], 0.7);
  for (const y of [0, height - 2.3]) casing(kit, accent!, [0.15, y, -0.05], [width - 0.15, y + 0.9, depth], 0.3);
  const face = front(depth - 0.1);
  screen(kit, face, 0.8, 4.4, width - 0.8, height - 2.8, light);
  gauge(kit, face, 1.45, 5.4, 2.7, 1.2, 0.26);
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 3; i++)
      disc(kit, row === 2 && i === 1 ? ORANGE : pale(SLATE), face, 1.5 + i * 1.5, 1.5 + row * 0.95, 0.36, 0.16);
  vents(kit, side(width - 0.3), -depth + 0.7, 2, 4.4, 2);
  kit.cylinder(NAVY, [1.4, height - 0.8, depth / 2], 0.45, 1, { sides: 10 });
  kit.animate(
    "blink",
    [1.4, height - 0.25, depth / 2],
    (tip) => tip.sphere(ORANGE, [1.4, height - 0.25, depth / 2], 0.5, { surface: "glow" }),
    { period: 1.8 },
  );
  disc(kit, CREAM, top(height - 1.2), 4.1, depth / 2, 0.5, 0.35);
};
