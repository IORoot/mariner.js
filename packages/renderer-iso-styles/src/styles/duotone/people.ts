/** User, client, laptop and phone: a worker, a control desk, a toughbook and a handset. */
import type { Model } from "../../style.ts";
import { beacon, crate, plinth, rod, stripes } from "./parts.ts";

/** A worker in dark overalls, hard hat on, waving a clipboard. */
export const user: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [x, z] = [width / 2, depth / 2];
  kit.cylinder(body!, [x, 0.25, z], 2.9, 0.5, { sides: 32 });
  kit.torus(accent!, [x, 0.45, z], 2.6, 0.18);
  for (const side of [-1.5, 0.3]) {
    kit.box(accent!, [x + side, 0.5, z - 0.6], [x + side + 1.2, 4.6, z + 0.6]);
    kit.box(accent!, [x + side - 0.1, 0.5, z - 0.7], [x + side + 1.3, 1.2, z + 1.1]);
  }
  kit.lathe(
    accent!,
    [x, 4.4, z],
    [
      [0, 0],
      [1.6, 0],
      [2.1, 3.2],
      [1.5, 4],
      [0, 4.1],
    ],
    { sides: 20 },
  );
  // Hi-vis bands.
  kit.cylinder(body!, [x, 5.6, z], 1.86, 0.5, { top: 1.96 });
  kit.cylinder(body!, [x, 6.7, z], 2.04, 0.5, { top: 2.14 });
  const arm = (on: typeof kit, side: -1 | 1) => {
    on.tube(
      accent!,
      [
        [x + side * 1.6, 7.8, z],
        [x + side * 2.7, 6.4, z + 0.3],
        [x + side * 2.3, 5, z + 1.4],
      ],
      0.55,
    );
    on.sphere(body!, [x + side * 2.3, 4.9, z + 1.5], 0.6);
  };
  arm(kit, -1);
  kit.animate(
    "bob",
    [0, 0, 0],
    (waving) => {
      arm(waving, 1);
      waving.box(body!, [x + 1.5, 4.2, z + 1.4], [x + 3.3, 6.4, z + 1.8]);
    },
    { period: 1.8 },
  );
  kit.sphere(body!, [x, 9.8, z], 1.5, { detail: 4 });
  for (const side of [-0.55, 0.55]) kit.sphere(accent!, [x + side, 9.9, z + 1.38], 0.22);
  kit.sphere(body!, [x, 10.6, z], 1.85, { detail: 5, scale: [1, 0.85, 1] });
  kit.cylinder(body!, [x, 10.5, z + 0.3], 2.25, 0.3);
  kit.box(accent!, [x - 0.3, 11.2, z - 1.7], [x + 0.3, height - 0.6, z + 1.7], { bevel: 0.25 });
  kit.animate("blink", [0, 0, 0], (lamp) => beacon(lamp, accent!, light!, [x, height - 0.6, z], 0.35));
};

/** A desk with a big display, a keyboard and the tower beneath. */
export const client: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  plinth(kit, body!, 0.2, 0.2, width - 0.2, depth - 0.2, 0.25);
  const desk = 3.4;
  for (const x of [0.6, width - 1.2])
    for (const z of [0.8, depth - 1.4]) kit.box(accent!, [x, 0.25, z], [x + 0.6, desk, z + 0.6]);
  kit.box(body!, [0.3, desk, 0.4], [width - 0.3, desk + 0.6, depth - 0.6]);
  const top = desk + 0.6;
  kit.box(accent!, [4, top, 1.6], [6, top + 0.3, 3.2]);
  rod(kit, accent!, [5, top, 2.2], [5, top + 1.6, 2.2], 0.45);
  kit.box(body!, [0.8, top + 1.1, 1.8], [width - 0.8, height, 2.8]);
  kit.box(accent!, [1.3, top + 1.6, 2.75], [width - 1.3, height - 0.5, 2.95]);
  // Lines of text coming and going.
  for (const [i, long] of [4.8, 3.4, 5.6].entries()) {
    const text = (on: typeof kit) =>
      on.box(body!, [1.9, height - 1.4 - i * 0.9, 2.9], [1.9 + long, height - 1 - i * 0.9, 3.02], { bevel: 0 });
    if (i) kit.animate("blink", [0, 0, 0], text, { period: i === 1 ? 1.7 : 2.9 });
    else text(kit);
  }
  kit.box(accent!, [2, top, 4.4], [7, top + 0.35, 6.4]);
  for (let z = 4.7; z < 6.2; z += 0.55)
    for (let x = 2.3; x < 6.5; x += 0.65)
      kit.box(body!, [x, top + 0.33, z], [x + 0.4, top + 0.42, z + 0.3], { bevel: 0 });
  kit.box(accent!, [7.7, top, 4.8], [8.7, top + 0.45, 6]);
  crate(kit, accent!, body!, [6.6, 0.25, 1.6], 2, 2.8, 4.2);
  kit.animate("blink", [0, 0, 0], (lamp) => beacon(lamp, accent!, light!, [width - 1.4, height, 2.3], 0.35));
};

/** An open laptop on a pallet. */
export const laptop: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  for (const x of [0.4, width / 2 - 0.5, width - 1.4]) kit.box(accent!, [x, 0, 0.4], [x + 1, 0.9, depth - 0.4]);
  for (let z = 0.4; z < depth - 1; z += 1.5) kit.box(body!, [0.2, 0.9, z], [width - 0.2, 1.3, z + 1.1]);
  const base = 1.3;
  kit.box(body!, [0.5, base, 2], [width - 0.5, base + 0.8, depth - 0.3]);
  const keys = base + 0.8;
  kit.box(accent!, [1.1, keys - 0.05, 2.5], [width - 1.1, keys + 0.08, 5.4], { bevel: 0 });
  for (let z = 2.75; z < 5; z += 0.7)
    for (let x = 1.4; x < width - 1.7; x += 0.9)
      kit.box(body!, [x, keys, z], [x + 0.55, keys + 0.18, z + 0.4], { bevel: 0 });
  kit.box(accent!, [3.6, keys - 0.05, 5.9], [width - 3.6, keys + 0.08, depth - 0.8], { bevel: 0 });
  // The lid, leaning back.
  const lid = (colour: string, u0: number, u1: number, v0: number, v1: number, out: number, thick: number) => {
    const at = (v: number, off: number): [number, number] => [2 - v * 0.22 + off, keys + v * 0.975];
    kit.slab(colour, [at(v0, out), at(v0, out + thick), at(v1, out + thick), at(v1, out)], u0, u1, { axis: "x" });
  };
  const tall = (height - keys) / 0.975;
  lid(body!, 0.5, width - 0.5, 0, tall, -0.3, 0.6);
  lid(accent!, 1, width - 1, 0.6, tall - 0.5, 0.25, 0.15);
  const middle = tall * 0.52;
  kit.animate(
    "throb",
    [width / 2, keys + middle * 0.975, 2.4 - middle * 0.22],
    (logo) => {
      const at = (v: number, off: number): [number, number] => [2 - v * 0.22 + off, keys + v * 0.975];
      logo.slab(
        light!,
        [at(tall * 0.38, 0.4), at(tall * 0.38, 0.46), at(tall * 0.66, 0.46), at(tall * 0.66, 0.4)],
        3.9,
        width - 3.9,
        { axis: "x", surface: "glow" },
      );
    },
    { period: 1.8 },
  );
  stripes(kit, accent!, 0.8, base + 0.1, width - 0.8, base + 0.7, depth - 0.3, 0.45);
};

/** A rugged handset standing in its charging cradle. */
export const phone: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  plinth(kit, accent!, 0, 0, width, depth, 0.5);
  const [z0, z1] = [depth / 2 - 0.6, depth / 2 + 0.4];
  kit.box(body!, [0.7, 1, z0], [width - 0.7, height - 0.3, z1], { bevel: 0.55 });
  kit.box(accent!, [1.2, 3.2, z1 - 0.1], [width - 1.2, height - 1.4, z1 + 0.12]);
  // Messages scrolling up, one place at a time.
  kit.animate(
    "slide",
    [0, 0, 0],
    (messages) => {
      for (let y = 3.5; y <= height - 3.6; y += 1.4)
        messages.box(body!, [1.6, y, z1 + 0.05], [width - 1.6, y + 0.8, z1 + 0.18], { bevel: 0 });
    },
    { period: 2, by: [0, 1.4, 0] },
  );
  kit.box(accent!, [2.2, height - 1, z1 - 0.1], [width - 2.2, height - 0.7, z1 + 0.1], { bevel: 0 });
  kit.animate("blink", [0, 0, 0], (button) => button.sphere(light!, [width / 2, 2.55, z1], 0.5, { surface: "glow" }), {
    period: 2,
  });
  kit.box(body!, [0.4, 0.5, z0 - 0.25], [width - 0.4, 2, depth - 0.1]);
  stripes(kit, accent!, 0.6, 0.8, width - 0.6, 1.7, depth - 0.1, 0.4);
  rod(kit, accent!, [width - 1.4, height - 0.4, z0 + 0.5], [width - 1.4, height + 1.2, z0 + 0.5], 0.3);
};
