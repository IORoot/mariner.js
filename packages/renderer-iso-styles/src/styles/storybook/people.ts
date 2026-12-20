/** User, client, laptop and phone. */
import type { Kit } from "../../kit.ts";
import type { Model } from "../../style.ts";
import { bush, darker, DARK, footing, paler, shadow, STONE, WOOD } from "./parts.ts";

/** A villager in a long coat and a hat. */
export const user: Model = (kit, { body, accent, light }) => {
  shadow(kit, 2, 1.4, 7.4, 4.8);
  footing(kit, 1.2, 0.5, 8.8, 5.5, 0.4);
  for (const x of [3.2, 5.4]) kit.box(DARK, [x, 0.4, 2.2], [x + 1.4, 1.6, 4.4], { bevel: 0.4 });
  kit.animate("bob", [5, 5, 3], (figure) => villager(figure, body!, accent!, light!), { period: 4 });
};

const villager = (kit: Kit, body: string, accent: string, light: string) => {
  kit.lathe(
    accent,
    [5, 1.3, 3],
    [
      [0, 0],
      [2.7, 0],
      [2.1, 2.4],
      [1.7, 4.4],
      [0.9, 5.2],
      [0, 5.3],
    ],
    { sides: 14 },
  );
  kit.torus(DARK, [5, 3.5, 3], 1.95, 0.2);
  for (const y of [4.3, 5, 5.7]) kit.sphere(light, [5, y, 4.95 - (y - 4.3) * 0.3], 0.2);
  for (const way of [-1, 1]) {
    kit.tube(
      accent,
      [
        [5 + way * 1.3, 5.8, 3],
        [5 + way * 2.6, 3.8, 3.4],
      ],
      0.55,
    );
    kit.sphere(body, [5 + way * 2.7, 3.4, 3.5], 0.5);
  }
  kit.sphere(body, [5, 8.4, 3], 2.1, { edges: false, detail: 3 });
  for (const x of [4.3, 5.7]) kit.sphere(DARK, [x, 8.5, 5], 0.24);
  kit.line([
    [4.4, 7.6, 5.02],
    [5, 7.35, 5.08],
    [5.6, 7.6, 5.02],
  ]);
  // A broad hat.
  const hat = darker(accent, 0.2);
  kit.cylinder(hat, [5, 9.9, 3], 2.8, 0.35);
  kit.cylinder(hat, [5, 10.9, 3], 1.7, 1.8, { top: 1.3 });
  kit.cylinder(light, [5, 10.35, 3], 1.72, 0.45);
};

/** A painted landscape on a screen facing the front at `z`: sky, hills, sun and a cottage. */
const view = (kit: Kit, x0: number, y0: number, x1: number, y1: number, z: number, sun: string) => {
  const [w, h] = [x1 - x0, y1 - y0];
  const at = (u: number, v: number): [number, number] => [x0 + u * w, y0 + v * h];
  kit.box("#a9d3d6", [x0, y0, z - 0.1], [x1, y1, z], { surface: "glow" });
  kit.slab(
    "#8cab4f",
    [at(0, 0), at(1, 0), at(1, 0.35), at(0.75, 0.55), at(0.4, 0.3), at(0.2, 0.45), at(0, 0.35)],
    z,
    z + 0.04,
    { surface: "glow" },
  );
  kit.cylinder(sun, [x0 + w * 0.2, y0 + h * 0.76, z + 0.03], h * 0.12, 0.04, { axis: "z", surface: "glow" });
  kit.slab(
    "#c8503c",
    [at(0.58, 0.36), at(0.78, 0.36), at(0.78, 0.52), at(0.68, 0.66), at(0.58, 0.52)],
    z + 0.05,
    z + 0.08,
    { surface: "glow" },
  );
  // A cloud crossing the sky.
  kit.animate(
    "slide",
    [0, 0, 0],
    (sky) => {
      for (const [u, v, r] of [
        [0.38, 0.78, 0.07],
        [0.46, 0.81, 0.1],
        [0.54, 0.78, 0.07],
      ] as const)
        sky.cylinder("#fbf7ea", [x0 + w * u, y0 + h * v, z + 0.07], h * r, 0.04, {
          axis: "z",
          surface: "glow",
          edges: false,
        });
    },
    { period: 5, by: [w * 0.35, 0, 0] },
  );
};

/** A chunky old computer on a wooden desk, with its keyboard. */
export const client: Model = (kit, { body, accent, light }) => {
  shadow(kit, 0.5, 0.6, 9, 6.6);
  kit.box(WOOD, [0, 1.3, 0.2], [10, 2, 7.8]);
  for (const x of [0.3, 8.9]) for (const z of [0.5, 6.7]) kit.box(darker(WOOD), [x, 0, z], [x + 0.8, 1.3, z + 0.8]);
  kit.box(accent!, [3.2, 2, 1.4], [6.8, 2.8, 3.6]);
  kit.box(body!, [0.9, 2.8, 0.8], [9.1, 9.6, 4], { bevel: 0.5 });
  kit.box(darker(body!, 0.2), [2, 3.5, 0], [8, 8.8, 0.9]);
  kit.box(DARK, [1.6, 3.6, 3.9], [8.4, 9, 4.1]);
  view(kit, 1.9, 3.9, 8.1, 8.7, 4.15, light!);
  kit.box(body!, [1.3, 2, 5.2], [7.3, 2.45, 7.4]);
  for (let z = 5.5; z < 7.2; z += 0.65)
    for (let x = 1.6; x < 6.8; x += 0.75) kit.box(accent!, [x, 2.45, z], [x + 0.55, 2.62, z + 0.45]);
  kit.sphere(body!, [8.6, 2.2, 6.3], 0.6, { scale: [1, 0.6, 1.4] });
};

export const laptop: Model = (kit, { body, accent, light }) => {
  shadow(kit, 0.5, 0.8, 9, 7);
  footing(kit, 0.1, 0.1, 9.9, 7.9, 0.4);
  kit.box(body!, [0.5, 0.4, 1.4], [9.5, 1.2, 7.6], { bevel: 0.2 });
  for (let z = 2.2; z < 4.8; z += 0.8)
    for (let x = 1.2; x < 8.6; x += 0.92) kit.box(accent!, [x, 1.2, z], [x + 0.68, 1.36, z + 0.55]);
  kit.box(darker(body!, 0.1), [3.5, 1.2, 5.3], [6.5, 1.27, 7]);
  kit.box(body!, [0.5, 1.2, 0.5], [9.5, 7.8, 1.3], { bevel: 0.2 });
  kit.box(DARK, [0.9, 1.7, 1.25], [9.1, 7.4, 1.4]);
  view(kit, 1.2, 2, 8.8, 7.1, 1.45, light!);
  bush(kit, 9.2, 0.4, 1, 0.45);
};

/** An upright handset leaning on a stone, its screen alight. */
export const phone: Model = (kit, { body, accent, light }) => {
  shadow(kit, 0.8, 0.2, 5, 1.6);
  footing(kit, 0, 0, 6, 2, 0.6, STONE);
  const rounded = (x0: number, y0: number, x1: number, y1: number): [number, number][] => [
    [x0 + 0.6, y0],
    [x1 - 0.6, y0],
    [x1, y0 + 0.6],
    [x1, y1 - 0.6],
    [x1 - 0.6, y1],
    [x0 + 0.6, y1],
    [x0, y1 - 0.6],
    [x0, y0 + 0.6],
  ];
  kit.slab(body!, rounded(0.7, 0.6, 5.3, 10.8), 0.4, 1.4);
  kit.box(DARK, [1.1, 1.9, 1.35], [4.9, 9.7, 1.45]);
  view(kit, 1.35, 5, 4.65, 9.45, 1.48, light!);
  // Messages under the picture.
  for (const [y, to, colour] of [
    [2.9, 4.6, light!],
    [2.2, 3.2, paler(accent!, 0.4)],
  ] as const) {
    kit.box(colour, [1.35, y, 1.4], [to, y + 0.55, 1.52]);
  }
  // The newest, arriving.
  kit.animate("blink", [2.5, 4.2, 1.45], (message) => message.box(accent!, [1.35, 3.9, 1.4], [3.8, 4.45, 1.52]), {
    period: 2.5,
  });
  kit.cylinder(DARK, [3, 1.25, 1.42], 0.35, 0.1, { axis: "z" });
  kit.box(DARK, [2.3, 10.1, 1.38], [3.7, 10.35, 1.45]);
};
