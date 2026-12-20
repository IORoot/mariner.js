/** Server, VM, container and function. */
import type { Point } from "../../kit.ts";
import { mix } from "../../mix.ts";
import type { Model } from "../../style.ts";
import {
  CYAN,
  DARK,
  glass,
  INK,
  lamps,
  MAGENTA,
  onFront,
  onRight,
  onTop,
  pins,
  RECESS,
  SILVER,
  slab,
  tray,
  upright,
  violet,
  WHITE,
} from "./parts.ts";

/** The dark of a screen, tinted by the accent. */
export const screen = (accent: string) => mix(accent, DARK, 0.8);

/** A tower of blades with light between them, under a glass cap. */
export const server: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  slab(kit, body!, [0.2, 0, 0.2], [width - 0.2, 0.7, depth - 0.2], { r: 0.7, b: 0.25 });
  const blades = 3;
  const [from, to] = [0.7, height - 1];
  const each = (to - from) / blades;
  for (let i = 0; i < blades; i++) {
    const y = from + i * each;
    // The lit gap under each blade.
    slab(kit, violet(light!), [0.75, y, 0.75], [width - 0.75, y + 0.35, depth - 0.75], {
      r: 0.4,
      b: 0.05,
      surface: "glow",
      fade: { colour: light!, along: [1, 0, -1] },
    });
    slab(kit, body!, [0.45, y + 0.3, 0.45], [width - 0.45, y + each, depth - 0.45], { r: 0.65, b: 0.28 });
    const [v, z] = [y + 0.3 + (each - 0.3) / 2, depth - 0.45];
    onFront(kit, [width / 2, v, z], (draw) => {
      draw.tile(screen(accent!), -1.7, -0.62, 1.7, 0.62, 0.25, 0, "solid");
      for (let k = 0; k < 3; k++) if (k !== i) draw.dot(k ? light! : CYAN, -1.25 + k * 0.45, 0, 0.14, 1);
      draw.rect(light!, 0.15, 0.08, 1.35, 0.26, 1);
      draw.rect(mix(light!, DARK, 0.4), 0.15, -0.28, 0.95, -0.1, 1);
    });
    onRight(kit, [width - 0.45, v, depth / 2], (draw) => {
      for (let k = -3; k <= 3; k++) draw.tile(RECESS, k * 0.5 - 0.12, -0.6, k * 0.5 + 0.12, 0.6, 0.12, 0, "solid");
    });
  }
  for (const odd of [0, 1]) {
    kit.animate(
      "blink",
      [width / 2, from, depth - 0.45],
      (lamps) => {
        for (let i = odd; i < blades; i += 2) {
          const v = from + i * each + 0.3 + (each - 0.3) / 2;
          onFront(lamps, [width / 2, v, depth - 0.45], (draw) => draw.dot(MAGENTA, -1.25 + i * 0.45, 0, 0.14, 1));
        }
      },
      { period: odd ? 2.6 : 1.8 },
    );
  }
  glass(kit, light!, [0.75, to, 0.75], [width - 0.75, height - 0.15, depth - 0.75], { r: 0.6, b: 0.3 });
};

/** A machine inside a machine: a glowing core in a glass case. */
export const vm: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const base = tray(kit, body!, width, depth, 1.4);
  lamps(kit, light!, [width - 2.9, 0.75, depth - 0.6], 3);
  slab(kit, RECESS, [1.2, base, 1.2], [width - 1.2, base + 0.25, depth - 1.2], { r: 0.5, b: 0.08 });
  // The host's frame: four posts and a lid's rim.
  const top = height - 0.35;
  for (const x of [1.15, width - 1.75]) {
    for (const z of [1.15, depth - 1.75]) slab(kit, body!, [x, base, z], [x + 0.6, top, z + 0.6], { r: 0.28, b: 0.1 });
  }
  for (const z of [1.15, depth - 1.65])
    slab(kit, body!, [1.15, top - 0.2, z], [width - 1.15, height, z + 0.5], { r: 0.25, b: 0.2 });
  for (const x of [1.15, width - 1.65])
    slab(kit, body!, [x, top - 0.2, 1.55], [x + 0.5, height, depth - 1.55], { r: 0.25, b: 0.2 });
  kit.animate(
    "bob",
    [width / 2, base, depth / 2],
    (guest) => {
      // The guest.
      const [lo, hi] = [2.35, width - 2.35];
      const [y0, y1] = [base + 0.7, height - 1.4];
      slab(guest, body!, [lo, y0, lo], [hi, y1, depth - lo], { r: 0.45, b: 0.35 });
      const face = (draw: Parameters<Parameters<typeof onFront>[2]>[0]) => {
        const r = (y1 - y0) / 2 - 0.35;
        draw.tile(violet(light!), -r, -r, r, r, 0.35, 0, "glow");
        draw.path(
          CYAN,
          [
            [0, r * 0.66],
            [r * 0.66, 0],
            [0, -r * 0.66],
            [-r * 0.66, 0],
            [0, r * 0.66],
          ],
          0.18,
          1,
        );
        draw.tile(WHITE, -r * 0.2, -r * 0.2, r * 0.2, r * 0.2, 0.1, 2);
      };
      onFront(guest, [width / 2, (y0 + y1) / 2, depth - lo], face);
      onRight(guest, [hi, (y0 + y1) / 2, depth / 2], face);
      onTop(guest, [width / 2, y1, depth / 2], (draw) => {
        draw.tile(light!, -1.1, -1.1, 1.1, 1.1, 0.3, 0);
        draw.tile(WHITE, -0.8, -0.8, 0.8, 0.8, 0.2, 1);
        draw.tile(screen(accent!), -0.55, -0.55, 0.55, 0.55, 0.15, 2);
      });
    },
    { period: 4 },
  );
  // The case's panes, in front of the guest.
  const pane = mix(light!, WHITE, 0.75);
  kit.box(pane, [1.75, base + 0.25, depth - 1.45], [width - 1.75, top - 0.2, depth - 1.4], {
    surface: "glass",
    edges: false,
  });
  kit.box(pane, [width - 1.45, base + 0.25, 1.75], [width - 1.4, top - 0.2, depth - 1.75], {
    surface: "glass",
    edges: false,
  });
};

/** A ribbed cartridge: a shipping container made as a module. */
export const container: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  slab(kit, body!, [0.2, 0, 0.3], [width - 0.2, 0.8, depth - 0.3], { r: 0.5, b: 0.25 });
  pins(kit, "right", width - 0.6, 1.4, depth - 1.4, 3, 0.4);
  const [x0, x1, z0, z1, y0, y1] = [0.5, width - 0.9, 0.6, depth - 0.6, 0.8, height - 0.2];
  slab(kit, body!, [x0, y0, z0], [x1, y1, z1], { r: 0.45, b: 0.35 });
  // Ribs of coloured glass, running violet to blue along it.
  const ribs = 6;
  for (let i = 0; i < ribs; i++) {
    const x = x0 + 0.65 + (i * (x1 - x0 - 1.3 - 0.62)) / (ribs - 1);
    const colour = mix(violet(light!), light!, i / (ribs - 1));
    slab(kit, colour, [x, y1 - 0.2, z0 + 0.45], [x + 0.62, y1 + 0.18, z1 - 0.45], { r: 0.25, b: 0.2 });
    upright(kit, colour, [x, y0 + 0.45, z1 - 0.1], [x + 0.62, y1 - 0.45, z1 + 0.18], { r: 0.28, b: 0.15 });
  }
  onFront(kit, [width / 2, 0.4, depth - 0.3], (draw) =>
    draw.tile(screen(accent!), -3.6, -0.22, 3.6, 0.22, 0.2, 0, "solid"),
  );
  kit.animate(
    "slide",
    [0, 0.4, depth - 0.3],
    (part) => {
      onFront(part, [width / 2 - 3.4, 0.4, depth - 0.3], (draw) => draw.tile(CYAN, 0, -0.14, 1.4, 0.14, 0.14, 1));
    },
    { by: [5.4, 0, 0], period: 2.5 },
  );
  // The doors at the end.
  onRight(kit, [x1, (y0 + y1) / 2, depth / 2], (draw) => {
    draw.tile(screen(accent!), -1.55, -1.45, 1.55, 1.45, 0.3, 0, "solid");
    draw.rect(SILVER, -0.04, -1.45, 0.04, 1.45, 1);
    for (const u of [-0.55, 0.55]) {
      draw.rect(INK, u - 0.06, -1.1, u + 0.06, 1.1, 1);
      draw.tile(light!, u - 0.32, -0.16, u + 0.32, 0.16, 0.12, 2);
    }
  });
  kit.animate(
    "blink",
    [x1, y1 - 0.55, depth / 2],
    (lamp) => {
      onRight(lamp, [x1, (y0 + y1) / 2, depth / 2], (draw) => draw.dot(CYAN, -1.1, 0.95, 0.18, 4));
    },
    { period: 2 },
  );
};

/** A slate in its dock, a lambda alight on its glass. */
export const lambda: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  slab(kit, body!, [0.2, 0, 0.1], [width - 0.2, 1.1, depth - 0.1], { r: 0.6, b: 0.3 });
  lamps(kit, light!, [width - 2.4, 0.55, depth - 0.1], 3);
  const [z0, z1] = [0.6, 1.9];
  upright(kit, body!, [1, 0.8, z0], [width - 1, height, z1], { r: 1.1, b: 0.3 });
  const [w, h] = [width - 3, height - 2.6];
  const centre: Point = [width / 2, 1.6 + h / 2, z1];
  upright(kit, violet(light!), [centre[0] - w / 2, 1.6, z1 - 0.1], [centre[0] + w / 2, 1.6 + h, z1 + 0.15], {
    r: 0.7,
    b: 0.12,
    fade: { colour: light!, along: [1, -1, 0] },
  });
  kit.animate(
    "throb",
    [centre[0], centre[1], z1 + 0.15],
    (mark) =>
      onFront(mark, [centre[0], centre[1], z1 + 0.15], (draw) => {
        const [a, b] = [w * 0.27, h * 0.34];
        // The frame's corners, then the lambda.
        for (const sx of [-1, 1]) {
          for (const sy of [-1, 1]) {
            const [u, v] = [sx * (w / 2 - 0.45), sy * (h / 2 - 0.45)];
            draw.path(
              CYAN,
              [
                [u - sx * 0.6, v],
                [u, v],
                [u, v - sy * 0.6],
              ],
              0.14,
              1,
            );
          }
        }
        draw.path(
          WHITE,
          [
            [-a * 0.75, b],
            [-a * 0.15, b],
            [a * 0.85, -b],
            [a * 1.15, -b],
          ],
          0.55,
          1,
        );
        draw.path(
          WHITE,
          [
            [a * 0.2, -b * 0.05],
            [-a * 0.75, -b],
          ],
          0.55,
          2,
        );
      }),
    { period: 3 },
  );
  onTop(kit, [width / 2, height, (z0 + z1) / 2], (draw) => {
    draw.tile(screen(accent!), -1, -0.18, 1, 0.18, 0.18, 0);
    draw.dot(light!, 0.55, 0, 0.12, 1);
  });
};
