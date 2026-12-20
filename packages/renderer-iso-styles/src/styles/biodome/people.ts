/** User, client, laptop and phone. */
import type { Model } from "../../style.ts";
import { mix } from "../../themes.ts";
import {
  bubbles,
  bush,
  DARK,
  front,
  HULL,
  knob,
  lamps,
  moss,
  plate,
  plinth,
  pod,
  rounded,
  SAGE,
  screen,
  side,
  SLATE,
  soft,
  vine,
} from "./parts.ts";

const SKIN = "#f5cfae";
const HAIR = "#3f5560";

/** A gardener of the dome: bob of dark hair, big collar, on a round stand. */
export const user: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [cx, cz] = [width / 2, depth / 2];
  plinth(kit, width, depth, 0.7, SAGE, 0.3);
  kit.lathe(
    body!,
    [cx, 0.7, cz],
    [
      [0.1, 0],
      [3.7, 0],
      [3.3, 2.4],
      [2.3, 4.6],
      [1, 5.3],
      [0.1, 5.4],
    ],
    { sides: 24, ...soft(body!) },
  );
  kit.torus(accent!, [cx, 5.8, cz], 1.25, 0.5);
  const head = 9;
  kit.sphere(SKIN, [cx, head, cz], 2.75, { detail: 5, edges: false });
  kit.sphere(HAIR, [cx, head + 0.55, cz - 0.55], 3, { detail: 4, scale: [1.05, 1, 0.95], edges: false });
  kit.sphere(HAIR, [cx - 0.7, head + 1.9, cz + 1.35], 1.55, { detail: 3, scale: [1.3, 0.7, 0.8], edges: false });
  for (const x of [cx - 0.95, cx + 0.95])
    kit.sphere(DARK, [x, head - 0.25, cz + 2.65], 0.3, { detail: 2, scale: [0.8, 1.2, 0.5], edges: false });
  for (const x of [cx - 1.6, cx + 1.6])
    kit.sphere("#eea08a", [x, head - 1, cz + 2.2], 0.38, { detail: 2, scale: [1, 0.7, 0.4], edges: false });
  const face = front(cz + 2.9);
  kit.animate(
    "throb",
    [cx, 2.9, cz + 3],
    (badge) => plate(badge, light!, face, cx - 0.7, 2.2, cx + 0.7, 3.6, 0.6, 0.25, { surface: "glow", edges: false }),
    { period: 2 },
  );
  // A sprout in the hair.
  kit.tube(
    "#6f8f4f",
    [
      [cx + 0.6, head + 3, cz],
      [cx + 0.9, head + 3.9, cz],
    ],
    0.12,
  );
  // The sprout's leaves turn to the light.
  kit.animate(
    "spin",
    [cx + 0.9, height - 0.15, cz],
    (sprout) => {
      for (const s of [-0.65, 0.65])
        sprout.sphere("#a3c46e", [cx + 0.9 + s, height - 0.15, cz], 0.6, {
          detail: 1,
          scale: [1, 0.45, 0.7],
          edges: false,
        });
    },
    { period: 5 },
  );
  bush(kit, width - 1.5, 0.6, depth - 1.5, 0.75, 6);
};

/** A terminal pod: a deep round-cornered monitor over its keyboard. */
export const client: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const cx = width / 2;
  plinth(kit, width, depth, 0.5, SAGE, 0.1);
  pod(kit, DARK, [cx - 1.6, 0.5, 0.9], [cx + 1.6, 1.3, 3.4], 0.6);
  kit.cylinder(SLATE, [cx, 2, 1.9], 0.55, 1.8);
  plate(kit, body!, front(0.7), 0.4, 2.6, width - 0.4, height - 0.4, 1.6, 2.5);
  screen(kit, front(3.2), 1.3, 3.5, width - 1.3, height - 1.3, light);
  lamps(kit, front(3.2), [[width - 1.7, 3.05]], 0.28, accent!, 1.6);
  bubbles(kit, [front(3.2).at(2.8, 4, 0.45), front(3.2).at(width - 2.8, 4.3, 0.45)], (height - 5.8) / 3, 1.8);
  pod(kit, body!, [0.9, 0.5, depth - 3], [width - 2.6, 1.2, depth - 0.5], 0.5);
  for (let z = depth - 2.5; z < depth - 0.8; z += 0.65) {
    for (let x = 1.4; x < width - 3.4; x += 0.95) kit.box(HULL, [x, 1.2, z], [x + 0.65, 1.38, z + 0.4]);
  }
  kit.sphere(accent!, [width - 1.4, 0.8, depth - 1.7], 0.75, {
    scale: [0.9, 0.7, 1.2],
    edges: false,
    ...soft(accent!),
  });
  moss(kit, 3, height - 0.4, 1.9, 1.9, 1, 2);
  bush(kit, 2.4, height - 0.55, 1.9, 0.6, 3);
  vine(kit, front(3.2), 0.85, height - 0.6, 3.6, 1, 0.15);
};

/** An open shell of a laptop. */
export const laptop: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  plinth(kit, width, depth, 0.35, SAGE, 0.1);
  pod(kit, body!, [0.4, 0.35, 1], [width - 0.4, 1.2, depth - 0.3], 0.9);
  for (let z = 2.3; z < 5; z += 0.8) {
    for (let x = 1.3; x < width - 1.8; x += 0.95) kit.box(HULL, [x, 1.2, z], [x + 0.65, 1.32, z + 0.5]);
  }
  pod(kit, SAGE, [width / 2 - 1.4, 1.2, depth - 2.4], [width / 2 + 1.4, 1.26, depth - 0.8], 0.3);
  plate(kit, body!, front(1), 0.4, 1.2, width - 0.4, height, 1, 0.55);
  screen(kit, front(1.55), 1, 1.8, width - 1, height - 0.6, light);
  bubbles(kit, [front(1.55).at(2.6, 2.3, 0.45), front(1.55).at(width - 2.6, 2.6, 0.45)], (height - 3.9) / 3, 1.8);
  for (const x of [1.6, width - 1.6]) kit.cylinder(DARK, [x, 1.25, 1.4], 0.35, 1.4, { axis: "x", sides: 12 });
  lamps(kit, front(depth - 0.3), [[width - 1.7, 0.8]], 0.25, accent!, 1.6);
  pod(kit, accent!, [width - 2.3, 1.2, depth - 2.2], [width - 1, 2.4, depth - 0.9], 0.65);
  moss(kit, 2.2, height, 1.2, 1.4, 0.5, 6);
  vine(kit, front(1.55), width - 0.6, height - 0.2, 3, 2, 0.1);
};

/** A chunky handset standing in its dock. */
export const phone: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const z1 = depth - 0.45;
  plinth(kit, width, depth, 0.9, SAGE, 0.05);
  plate(kit, body!, front(0.45), 0.55, 0.9, width - 0.55, height, 1.1, z1 - 0.45);
  const face = front(z1);
  screen(kit, face, 1, 2.3, width - 1, height - 1.1, light);
  bubbles(kit, [face.at(width / 2 - 1, 2.8, 0.45), face.at(width / 2 + 1, 3.1, 0.45)], (height - 4.9) / 3, 1.6);
  plate(kit, DARK, face, width / 2 - 0.7, height - 0.75, width / 2 + 0.7, height - 0.45, 0.15, 0.08);
  lamps(kit, face, [[width / 2, 1.65]], 0.48, accent!, 2);
  kit.slab(
    mix(accent!, "#ffffff", 0.2),
    rounded(0.4, height - 4, depth - 0.4, height - 2.4, 0.3),
    width - 0.6,
    width - 0.4,
    { axis: "x" },
  );
  bush(kit, 0.9, 0.8, depth - 0.6, 0.45, 5);
};
