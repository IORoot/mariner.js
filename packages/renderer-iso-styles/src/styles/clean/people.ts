/** User, client, laptop and phone. */
import { Matrix4 } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { Kit } from "../../kit.ts";
import type { Model } from "../../style.ts";
import {
  CASE,
  DARK,
  DEEP,
  dot,
  drum,
  front,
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

const SKIN = "#e8bd9c";
const HAIR = "#6b4f42";

/** A figure in a lab coat on a round stand, holding a clipboard. */
export const user: Model = (kit, { body, accent, light }, _theme, { width, depth }) => {
  const [x, z] = [width / 2, depth / 2];
  shadow(kit, x - 2.8, z - 2.6, x + 2.8, z + 2.6, 2.6);
  drum(kit, STONE, x, z, 2.7, 0, 0.45, 0.15);
  for (const dx of [-1.15, 0.2]) {
    kit.box(DARK, [x + dx, 0.6, z - 0.5], [x + dx + 0.95, 4.4, z + 0.5], { bevel: 0.25 });
    kit.box(DEEP, [x + dx, 0.4, z - 0.5], [x + dx + 0.95, 1, z + 1], { bevel: 0.25 });
  }
  soft(
    kit,
    body!,
    [
      [x - 2, 3.6],
      [x + 2, 3.6],
      [x + 1.75, 8.1],
      [x + 1, 8.6],
      [x - 1, 8.6],
      [x - 1.75, 8.1],
    ],
    z - 1,
    z + 1,
    0.4,
  );
  soft(
    kit,
    accent!,
    [
      [x - 0.75, 8.5],
      [x + 0.75, 8.5],
      [x, 6.4],
    ],
    z + 0.8,
    z + 1.08,
    0.05,
  );
  patch(kit, STONE, front(z + 1), x - 0.06, 3.9, x + 0.06, 6.4, 0.04);
  patch(kit, accent!, front(z + 1), x + 0.55, 6.3, x + 1.25, 6.6, 0.12);
  for (const side of [-1, 1]) {
    const ax = x + side * 2.15;
    kit.box(body!, [ax - 0.45, 5, z - 0.55], [ax + 0.45, 8.2, z + 0.55], { bevel: 0.4 });
    kit.sphere(SKIN, [ax, 4.75, z], 0.42);
  }
  kit.box(DARK, [x + 1.5, 3.6, z + 0.5], [x + 3.2, 5.8, z + 0.8], { bevel: 0.1 });
  patch(kit, CASE, front(z + 0.8), x + 1.7, 3.8, x + 3, 5.4, 0.08);
  winking(kit, 2, (lamp) => dot(lamp, light!, front(z + 0.8), x + 2.35, 5.45, 0.24, 0.2, "glow"));
  drum(kit, SKIN, x, z, 0.55, 8.5, 9.2, 0.1);
  kit.animate(
    "bob",
    [x, 10.4, z],
    (head) => {
      head.sphere(SKIN, [x, 10.4, z], 1.55, { detail: 8 });
      head.sphere(HAIR, [x, 11, z - 0.3], 1.62, { scale: [1.05, 0.85, 1], detail: 8 });
      for (const dx of [-0.55, 0.55]) head.sphere(DEEP, [x + dx, 10.3, z + 1.5], 0.17);
    },
    { period: 4 },
  );
};

/** A desktop computer: a monitor on its foot, a keyboard, a mouse and a slim tower. */
export const client: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  shadow(kit, 0.6, 0.6, 7.6, 3.4);
  kit.box(STONE, [2.4, 0, 1], [5.6, 0.35, 3.2], { bevel: 0.15 });
  kit.box(TAUPE, [3.5, 0.3, 1.2], [4.5, 4, 1.8], { bevel: 0.2 });
  kit.box(body!, [0.2, 3.2, 1.6], [7.8, height, 2.6], { bevel: 0.3 });
  screen(kit, front(2.6), 0.6, 3.7, 7.4, height - 0.4, accent!, light!);
  // The tower.
  shadow(kit, 8.2, 0.8, 9.6, 5);
  kit.box(body!, [8.2, 0, 0.8], [9.7, 6, 5], { bevel: 0.35 });
  winking(kit, 2.5, (lamp) => dot(lamp, light!, front(5), 8.95, 5.1, 0.28, 0.12, "glow"));
  drum(kit, DARK, 8.95, 2.9, 0.7, 5.9, 6.1, 0.05);
  kit.animate(
    "spin",
    [8.95, 6.2, 2.9],
    (fan) => {
      fan.box(STONE, [8.35, 6.1, 2.8], [9.55, 6.22, 3], { bevel: 0.05 });
      fan.box(STONE, [8.85, 6.1, 2.3], [9.05, 6.22, 3.5], { bevel: 0.05 });
    },
    { period: 1.5 },
  );
  slots(kit, front(5), 8.5, 1, 9.4, 3, 4);
  patch(kit, accent!, right(9.7), 1.4, 4.6, 4.4, 5, 0.06);
  // Keyboard and mouse.
  shadow(kit, 0.8, 5.2, 6.4, 7.6, 0.3);
  kit.box(TAUPE, [0.8, 0, 5.2], [6.4, 0.45, 7.6], { bevel: 0.18 });
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 8; col++)
      patch(kit, CASE, top(0.45), 1.05 + col * 0.66, 5.45 + row * 0.68, 1.55 + col * 0.66, 5.95 + row * 0.68, 0.14);
  }
  kit.box(body!, [7.3, 0, 5.8], [8.6, 0.65, 7.6], { bevel: 0.3 });
  patch(kit, accent!, top(0.65), 7.85, 6, 8.05, 6.5, 0.06);
};

export const laptop: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  shadow(kit, 0.4, 1.8, width - 0.4, depth - 0.2, 0.5);
  kit.prism(body!, rounded(0.4, 1.8, width - 0.4, depth - 0.2, 0.5), 0.05, 0.7);
  patch(kit, STONE, top(0.7), 1, 2.4, width - 1, 5.4, 0.04);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 11; col++)
      patch(kit, DARK, top(0.72), 1.2 + col * 0.695, 2.6 + row * 0.7, 1.72 + col * 0.695, 3.12 + row * 0.7, 0.1);
  }
  patch(kit, STONE, top(0.7), width / 2 - 1.4, 5.8, width / 2 + 1.4, 7.4, 0.05);
  kit.cylinder(TAUPE, [width / 2, 0.7, 1.9], 0.28, width - 3, { axis: "x", sides: 12 });
  // The lid, upright in its own coordinates and then tipped back about the hinge.
  const tall = height - 0.8;
  const lid = (part: Kit) => {
    part.box(body!, [0.4, 0, -0.45], [width - 0.4, tall, 0], { bevel: 0.2 });
    screen(part, front(0), 0.8, 0.5, width - 0.8, tall - 0.4, accent!, light!);
  };
  const tip = new Matrix4().makeTranslation(0, 0.65, 2).multiply(new Matrix4().makeRotationX(-0.22));
  const placed = (into: Kit): Kit => ({
    ...into,
    box: (colour, min, max, options = {}) => tipped(into, tip, colour, min, max, options.surface),
    animate: (motion, pivot, draw, options) => into.animate(motion, pivot, (part) => draw(placed(part)), options),
  });
  lid(placed(kit));
};

/** A box leant by `matrix`, its edges softened like the others'. */
const tipped = (
  kit: Kit,
  matrix: Matrix4,
  colour: string,
  min: readonly number[],
  max: readonly number[],
  surface: "solid" | "glow" | "glass" = "solid",
) => {
  const size = [0, 1, 2].map((i) => max[i]! - min[i]!) as [number, number, number];
  const geometry = new RoundedBoxGeometry(...size, 2, Math.min(0.12, ...size.map((s) => s / 2.1)));
  geometry.translate(min[0]! + size[0] / 2, min[1]! + size[1] / 2, min[2]! + size[2] / 2);
  kit.mesh(colour, geometry.applyMatrix4(matrix), { surface });
};

/** A handset standing in its charging dock. */
export const phone: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  shadow(kit, 0.2, 0.1, width - 0.2, depth - 0.1, 0.5);
  kit.box(STONE, [0.2, 0, 0.1], [width - 0.2, 1.1, depth - 0.1], { bevel: 0.4 });
  dot(kit, light!, front(depth - 0.1), width / 2, 0.55, 0.2, 0.1, "glow");
  const z = 1.4;
  soft(kit, body!, rounded(0.5, 0.8, width - 0.5, height, 0.7), 0.6, z, 0.2);
  const face = front(z);
  soft(kit, DEEP, rounded(0.75, 1.3, width - 0.75, height - 0.25, 0.5), z - 0.1, z + 0.12, 0.04);
  patch(kit, accent!, face, 1, 1.9, width - 1, height - 0.9, 0.16, "glow");
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const [u, v] = [1.35 + col * 1.15, 5.6 + row * 1.25];
      if ((row + col) % 3 !== 1)
        patch(kit, [CASE, light!, PALE][(row + col) % 3]!, face, u, v, u + 0.8, v + 0.8, 0.2, "glow");
    }
  }
  // Apps with something to say.
  winking(kit, 2.2, (waiting) => {
    for (const [col, row] of [
      [1, 0],
      [0, 1],
      [2, 2],
    ] as const)
      patch(
        waiting,
        light!,
        face,
        1.35 + col * 1.15,
        5.6 + row * 1.25,
        2.15 + col * 1.15,
        6.4 + row * 1.25,
        0.2,
        "glow",
      );
  });
  patch(kit, CASE, face, 1.35, 2.5, width - 1.35, 4.4, 0.2, "glow");
  patch(kit, accent!, face, 1.7, 3.6, width - 2.2, 3.95, 0.23, "glow");
  patch(kit, TAUPE, face, 1.7, 2.95, width - 1.7, 3.2, 0.23, "glow");
  patch(kit, TAUPE, face, width / 2 - 0.6, height - 0.65, width / 2 + 0.6, height - 0.45, 0.15);
};
