/** Server, VM, container and function: a tower cabinet, a glazed incubator, a transport case and a reader. */
import type { Model } from "../../style.ts";
import {
  CASE,
  DARK,
  DEEP,
  dot,
  drum,
  FOOT,
  feet,
  front,
  handle,
  PALE,
  patch,
  right,
  screen,
  shadow,
  slots,
  soft,
  STONE,
  TAUPE,
  top,
  winking,
} from "./parts.ts";

export const server: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  feet(kit, 0.2, 0.2, width - 0.2, depth - 0.2);
  kit.box(DARK, [0.2, FOOT, 0.2], [width - 0.2, 1.2, depth - 0.2]);
  kit.box(body!, [0.2, 1.2, 0.2], [width - 0.2, height - 0.5, depth - 0.2], { bevel: 0.45 });
  kit.box(accent!, [0.25, height - 0.6, 0.25], [width - 0.25, height, depth - 0.25], { bevel: 0.3 });
  const face = front(depth - 0.2);
  patch(kit, DEEP, face, 0.7, 2.2, width - 0.7, height - 1.3, 0.08);
  const each = (height - 3.8) / 5;
  for (let i = 0; i < 5; i++) {
    const v = 2.4 + i * each;
    patch(kit, DARK, face, 0.9, v, width - 0.9, v + each - 0.2, 0.2);
    patch(kit, STONE, face, 1.2, v + 0.3, width - 2, v + 0.55, 0.28);
  }
  for (const [odd, period] of [
    [0, 1.8],
    [1, 2.6],
  ] as const) {
    winking(kit, period, (lamps) => {
      for (let i = odd; i < 5; i += 2)
        dot(lamps, light!, face, width - 1.35, 2.3 + i * each + each / 2, 0.19, 0.3, "glow");
    });
  }
  slots(kit, face, 1, 1.45, width - 1, 2, 2);
  const side = right(width - 0.2);
  slots(kit, side, 1.2, 2.2, depth - 1.2, 4.6, 5);
  patch(kit, accent!, side, 1.2, height - 2.2, depth - 1.2, height - 1.5);
};

export const vm: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  feet(kit, 0.4, 0.4, width - 0.4, depth - 0.6);
  const z = depth - 0.6;
  kit.box(body!, [0.4, FOOT, 0.4], [width - 0.4, height, z], { bevel: 0.6 });
  const face = front(z);
  // The control strip over the chamber's window.
  patch(kit, STONE, face, 1, height - 2.1, width - 1, height - 0.7, 0.1);
  screen(kit, face, 1.3, height - 1.9, 3.9, height - 0.9, accent!, light!, false);
  for (let i = 1; i < 3; i++) dot(kit, DARK, face, width - 3.1 + i * 0.75, height - 1.4, 0.24, 0.26);
  winking(kit, 2.4, (lamp) => dot(lamp, light!, face, width - 3.1, height - 1.4, 0.24, 0.26, "glow"));
  // The window, with a smaller machine inside.
  patch(kit, STONE, face, 1, 1.1, width - 1, height - 2.5, 0.2);
  patch(kit, DEEP, face, 1.45, 1.55, width - 1.45, height - 2.95, 0.24);
  const inner = z + 0.24;
  kit.box(TAUPE, [1.5, 2.3, inner - 0.05], [width - 1.5, 2.5, inner + 0.25], { bevel: 0.05 });
  kit.animate(
    "bob",
    [width / 2, 3.6, inner],
    (guest) => {
      guest.box(CASE, [2.5, 2.8, inner - 0.05], [width - 2.5, 4.4, inner + 0.35], { bevel: 0.15 });
      patch(guest, accent!, front(inner + 0.35), 2.75, 3.3, 4.2, 4.2, 0.06, "glow");
      dot(guest, light!, front(inner + 0.35), 4.9, 3.7, 0.2, 0.1, "glow");
    },
    { period: 4 },
  );
  handle(kit, face, width - 1.9, 2, width - 1.65, height - 3.4);
  const side = right(width - 0.4);
  slots(kit, side, 1.3, 1.2, z - 1.3, 3.2, 4);
  patch(kit, accent!, side, 0.9, height - 2.1, z - 0.5, height - 1.5, 0.06);
  patch(kit, STONE, top(height), 1.4, 1.4, width - 1.4, z - 1, 0.18);
};

export const container: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  feet(kit, 0.2, 0.2, width - 0.2, depth - 0.2);
  const lid = height - 1;
  kit.box(accent!, [0.5, FOOT + 0.2, 0.35], [width - 0.5, lid, depth - 0.35], { bevel: 0.2 });
  for (const x of [0.2, width - 1]) kit.box(body!, [x, FOOT, 0.2], [x + 0.8, lid + 0.3, depth - 0.2], { bevel: 0.25 });
  // Ribs down the long side and over the lid.
  for (let x = 1.55; x < width - 1.6; x += 1.15) {
    kit.box(accent!, [x, FOOT + 0.5, depth - 0.4], [x + 0.55, lid - 0.3, depth - 0.15], { bevel: 0.1 });
    kit.box(accent!, [x, lid - 0.05, 0.6], [x + 0.55, lid + 0.15, depth - 0.6], { bevel: 0.1 });
  }
  patch(kit, CASE, front(depth - 0.15), 3.6, 1.5, 6.4, 3, 0.1);
  patch(kit, DARK, front(depth - 0.05), 3.9, 2.3, 5.6, 2.6, 0.06);
  winking(kit, 2, (lamp) => dot(lamp, light!, front(depth - 0.05), 4.2, 1.9, 0.24, 0.14, "glow"));
  // The carrying handle.
  for (const x of [3.4, width - 4])
    kit.box(DARK, [x, lid, depth / 2 - 0.25], [x + 0.6, height, depth / 2 + 0.25], { bevel: 0.15 });
  kit.box(DARK, [3.4, height - 0.45, depth / 2 - 0.3], [width - 3.4, height, depth / 2 + 0.3], { bevel: 0.2 });
  for (const v of [1.3, lid - 1])
    patch(kit, DARK, right(width - 0.2), depth / 2 - 0.9, v, depth / 2 + 0.9, v + 0.45, 0.12);
};

/** A great lambda on the display of a slim reader. */
export const lambda: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  shadow(kit, 0.3, 0.3, width - 0.3, depth - 0.2);
  kit.box(STONE, [0.3, 0, 0.3], [width - 0.3, 1.3, depth - 0.2], { bevel: 0.4 });
  for (let i = 1; i < 3; i++) dot(kit, DARK, front(depth - 0.2), width - 3 + i * 0.7, 0.7, 0.2, 0.16);
  winking(kit, 1.8, (lamp) => dot(lamp, light!, front(depth - 0.2), width - 3, 0.7, 0.24, 0.16, "glow"));
  slots(kit, front(depth - 0.2), 1.1, 0.4, 4, 1, 2);
  kit.box(TAUPE, [width / 2 - 1, 1.3, 0.8], [width / 2 + 1, 2.2, depth - 1.3]);
  const z = depth - 0.9;
  kit.box(body!, [0.3, 2, z - 1.4], [width - 0.3, height, z], { bevel: 0.4 });
  patch(kit, DEEP, front(z), 0.8, 2.5, width - 0.8, height - 0.5, 0.14);
  patch(kit, accent!, front(z), 1.15, 2.85, width - 1.15, height - 0.85, 0.17, "glow");
  const [cx, low, high] = [width / 2, 3.5, height - 1.5];
  const tall = high - low;
  // The long stroke from top left to bottom right, then the short leg.
  kit.animate(
    "throb",
    [cx, (low + high) / 2, z + 0.25],
    (glyph) => {
      soft(
        glyph,
        CASE,
        [
          [cx - 2.2, high],
          [cx - 0.6, high],
          [cx + 2.4, low],
          [cx + 0.9, low],
        ],
        z + 0.1,
        z + 0.45,
        0.08,
      );
      soft(
        glyph,
        CASE,
        [
          [cx - 2.4, low],
          [cx - 0.9, low],
          [cx + 0.45, low + tall * 0.55],
          [cx - 0.3, low + tall * 0.72],
        ],
        z + 0.12,
        z + 0.43,
        0.08,
      );
    },
    { period: 2.5 },
  );
  patch(kit, PALE, top(height), 1.2, z - 1, width - 1.2, z - 0.5, 0.08);
  drum(kit, accent!, width - 1.6, depth - 1, 0.45, 1.3, 1.55, 0.1);
};
