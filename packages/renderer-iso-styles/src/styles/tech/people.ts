/** User, client, laptop and phone. */
import { Matrix4 } from "three";
import { mix } from "../../mix.ts";
import type { Model } from "../../style.ts";
import { screen } from "./compute.ts";
import {
  CYAN,
  type Flat,
  flat,
  INK,
  lamps,
  MAGENTA,
  onFront,
  onTop,
  pins,
  puck,
  readout,
  RECESS,
  SILVER,
  slab,
  slabGeometry,
  upright,
  violet,
  WHITE,
} from "./parts.ts";

/** A figure in white gloss with a glass visor, on a lit dais. */
export const user: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [cx, cz] = [width / 2, depth / 2];
  puck(kit, body!, [cx, 0, cz], depth / 2 - 0.1, 0.9);
  puck(kit, violet(light!), [cx, 0.9, cz], depth / 2 - 0.8, 0.2, {
    surface: "glow",
    fade: { colour: light!, along: [1, 0, -1] },
  });
  puck(kit, body!, [cx, 1.05, cz], depth / 2 - 1.1, 0.25, { b: 0.1 });
  const neck = height - 4.6;
  kit.lathe(
    body!,
    [cx, 1.25, cz],
    [
      [0, 0],
      [1.7, 0],
      [2.05, 0.35],
      [2.2, neck - 3],
      [1.95, neck - 2],
      [1.2, neck - 1.35],
      [0, neck - 1.2],
    ],
    { sides: 40 },
  );
  kit.sphere(body!, [cx, height - 2.1, cz], 2.05, { detail: 10 });
  // The visor.
  upright(kit, violet(light!), [cx - 1.35, height - 2.8, cz + 1.4], [cx + 1.35, height - 1.3, cz + 2.15], {
    r: 0.7,
    b: 0.3,
    fade: { colour: light!, along: [1, -0.4, 0] },
  });
  onFront(kit, [cx, height - 2.05, cz + 2.15], (draw) => {
    for (const u of [-0.5, 0.5]) draw.tile(CYAN, u - 0.2, -0.22, u + 0.2, 0.22, 0.2, 0);
  });
  kit.animate(
    "throb",
    [cx, neck * 0.55, cz + 2.2],
    (badge) =>
      onFront(badge, [cx, neck * 0.55, cz + 2.2], (draw) => {
        draw.tile(screen(accent!), -0.85, -0.85, 0.85, 0.85, 0.35, 1, "solid");
        draw.dot(light!, 0, 0.26, 0.26, 2);
        draw.ring(light!, 0, -0.55, 0, 0.45, 2, 0, 0.5);
      }),
    { period: 2.5 },
  );
};

/** What a computer's screen shows: a window with a side bar, a dial and bars. */
const app = (draw: Flat, w: number, h: number, light: string) => {
  draw.rect(mix(light, "#1d1c31", 0.55), -w / 2 + 0.25, h / 2 - 0.55, w / 2 - 0.25, h / 2 - 0.25, 1);
  for (let i = 0; i < 3; i++) draw.dot([MAGENTA, CYAN, WHITE][i]!, -w / 2 + 0.55 + i * 0.35, h / 2 - 0.4, 0.1, 2);
  readout(draw, w - 0.5, h - 1, light, 2);
};

/** The screen's cursor, to be blinked. */
const cursor = (draw: Flat, w: number, h: number) =>
  draw.rect(WHITE, w * 0.31, h * 0.2, w * 0.31 + 0.45, h * 0.2 + 0.2, 4);

/** A desktop: a broad screen on a silver foot, with its keyboard and mouse. */
export const client: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  puck(kit, body!, [width / 2, 0, 2.2], 1.8, 0.45);
  slab(kit, SILVER, [width / 2 - 0.6, 0.4, 1.2], [width / 2 + 0.6, 4, 1.9], { r: 0.25, b: 0.1 });
  const [y0, z1] = [2.8, 2.9];
  upright(kit, body!, [0.4, y0, 1.7], [width - 0.4, height, z1], { r: 0.8, b: 0.3 });
  onFront(kit, [width / 2, (y0 + height) / 2, z1], (draw) => {
    const [w, h] = [width - 1.8, height - y0 - 1.3];
    draw.tile(screen(accent!), -w / 2, -h / 2, w / 2, h / 2, 0.45, 0, "solid");
    app(draw, w, h, light!);
  });
  const [w, h] = [width - 1.8, height - y0 - 1.3];
  const middle = [width / 2, (y0 + height) / 2, z1] as const;
  kit.animate(
    "blink",
    middle,
    (part) =>
      onFront(part, middle, (draw) => {
        cursor(draw, w, h);
        draw.dot(light!, 0, -h / 2 - 0.33, 0.14, 0);
      }),
    { period: 1.5 },
  );
  slab(kit, body!, [0.6, 0, 4.6], [7.4, 0.55, depth - 0.4], { r: 0.5, b: 0.2 });
  onTop(kit, [0, 0.55, 0], (draw) => {
    for (let row = 0; row < 3; row++) {
      for (let k = 0; k < 9; k++) {
        const [x, z] = [1 + k * 0.67 + row * 0.1, 5 + row * 0.75];
        draw.tile(k === 8 && row === 1 ? light! : RECESS, x, -z - 0.55, x + 0.52, -z, 0.15, 0, "solid");
      }
    }
  });
  puck(kit, body!, [8.7, 0, 5.7], 0.8, 0.7, { b: 0.4 });
  onTop(kit, [8.7, 0.7, 5.7], (draw) => draw.tile(violet(light!), -0.1, -0.1, 0.1, 0.45, 0.1, 0));
};

export const laptop: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const deck = 0.9;
  slab(kit, body!, [0.4, 0, 1.3], [width - 0.4, deck, depth - 0.3], { r: 0.8, b: 0.3 });
  pins(kit, "left", 0.4, 3, 5.6, 3, 0.4);
  onTop(kit, [0, deck, 0], (draw) => {
    draw.tile(RECESS, 1, -5.3, width - 1, -2, 0.25, 0, "solid");
    for (let row = 0; row < 4; row++) {
      for (let k = 0; k < 11; k++) {
        const [x, z] = [1.2 + k * 0.7, 2.2 + row * 0.75];
        if (row === 3 && k > 2 && k < 8) continue;
        draw.tile(WHITE, x, -z - 0.58, x + 0.55, -z, 0.14, 1, "solid");
      }
    }
    draw.tile(WHITE, 3.3, -5.2, 6.7, -4.65, 0.14, 1, "solid");
    draw.tile(RECESS, 3.4, -7.2, 6.6, -5.7, 0.3, 0, "solid");
  });
  lamps(kit, light!, [width - 2.4, 0.45, depth - 0.3], 3);
  // The lid, leaning back from its hinge.
  const lean = -0.17;
  const tall = (height - deck) / Math.cos(lean);
  const hinge = new Matrix4().makeRotationX(lean).setPosition(width / 2, deck, 2);
  const lid = slabGeometry(width - 0.8, 0.45, tall, { r: 0.6, b: 0.2 })
    .rotateX(Math.PI / 2)
    .translate(0, tall / 2, -0.45);
  kit.mesh(body!, lid.applyMatrix4(hinge));
  const face = hinge.clone().multiply(new Matrix4().makeTranslation(0, tall / 2, 0));
  flat(kit, face, (draw) => {
    const [w, h] = [width - 1.6, tall - 0.9];
    draw.tile(screen(accent!), -w / 2, -h / 2, w / 2, h / 2, 0.4, 0, "solid");
    app(draw, w, h, light!);
  });
  kit.animate(
    "blink",
    [width / 2, height / 2, 2],
    (part) => flat(part, face, (draw) => cursor(draw, width - 1.6, tall - 0.9)),
    { period: 1.5 },
  );
};

/** A handset in its dock, its screen full of little apps. */
export const phone: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  slab(kit, body!, [0.1, 0, 0.05], [width - 0.1, 1.1, depth - 0.05], { r: 0.7, b: 0.3 });
  kit.animate(
    "blink",
    [width / 2, 0.55, depth - 0.05],
    (part) =>
      onFront(part, [width / 2, 0.55, depth - 0.05], (draw) =>
        draw.tile(violet(light!), -1.3, -0.14, 1.3, 0.14, 0.14, 0),
      ),
    { period: 3 },
  );
  const [z0, z1] = [0.45, 1.35];
  upright(kit, body!, [0.5, 0.9, z0], [width - 0.5, height, z1], { r: 0.9, b: 0.25 });
  const [w, h] = [width - 1.6, height - 2.2];
  onFront(kit, [width / 2, 1.4 + h / 2, z1], (draw) => {
    draw.tile(screen(accent!), -w / 2, -h / 2, w / 2, h / 2, 0.55, 0, "solid");
    draw.tile(INK, -0.55, h / 2 - 0.4, 0.55, h / 2 - 0.18, 0.1, 1);
    draw.ring(mix(light!, "#1d1c31", 0.5), 0, h * 0.2, 0.85, 1.25, 1);
    draw.dot(WHITE, 0, h * 0.2, 0.3, 1);
    for (let row = 0; row < 2; row++) {
      for (let k = 0; k < 3; k++) {
        const [u, v] = [-1.55 + k * 1.15, -0.9 - row * 1.25];
        draw.tile(mix(violet(light!), CYAN, (k + row) / 4), u, v - 0.8, u + 0.8, v, 0.22, 1);
      }
    }
    draw.tile(WHITE, -0.7, -h / 2 + 0.25, 0.7, -h / 2 + 0.4, 0.07, 1);
  });
  // The dial turns.
  const dial = [width / 2, 1.4 + h / 2 + h * 0.2, z1] as const;
  kit.animate(
    "roll",
    dial,
    (part) =>
      onFront(part, dial, (draw) => {
        draw.ring(MAGENTA, 0, 0, 0.85, 1.25, 2, 0.1, 0.45);
        draw.ring(CYAN, 0, 0, 0.85, 1.25, 2, 0.45, 0.85);
      }),
    { period: 3 },
  );
};
