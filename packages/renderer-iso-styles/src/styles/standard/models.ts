/** This style's own model of each object type: the usual symbol, or the equipment's true shape. */
import { ExtrudeGeometry, Shape, Vector2 } from "three";
import type { Kit, Point } from "../../kit.ts";
import { mix } from "../../mix.ts";
import type { Model } from "../../style.ts";
import { gadgets } from "./gadgets.ts";
import {
  arrow,
  body as block,
  circle,
  DARK,
  front,
  letters,
  MID,
  type Outline,
  rect,
  rounded,
  shadow,
  stroke,
  top,
  WHITE,
} from "./parts.ts";

/** A rack server's worth of units stacked, each with drive bays, lamps and vents. */
const server: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [x1, z] = [width - 0.4, depth - 0.5];
  shadow(kit, 0.4, 0.5, x1, z);
  const unit = height / 3;
  for (let n = 0; n < 3; n++) {
    const y = n * unit;
    block(kit, body!, 0.4, y + 0.1 * Math.min(1, n * 10), 0.5, x1, y + unit - 0.15, z);
    front(kit, accent!, z, rect(0.65, y + 0.35, 1.25, y + unit - 0.4));
    kit.animate(
      "blink",
      [0.95, y + unit - 0.85, z],
      (lamp) => front(lamp, light!, z + 0.1, circle(0.95, y + unit - 0.85, 0.2), 0.1),
      { period: n === 1 ? 3.1 : 2 },
    );
    const bay = (x1 - 1.85) / 4;
    for (let i = 0; i < 4; i++) {
      const x = 1.55 + i * bay;
      front(kit, DARK, z, rect(x, y + 0.4, x + bay - 0.2, y + unit - 0.45));
      front(kit, MID, z + 0.1, rect(x + 0.15, y + 0.65, x + bay - 0.35, y + 0.9), 0.1);
    }
    for (let i = 0; i < 5; i++) {
      const at = 1.2 + i * 0.75;
      kit.slab(MID, rect(at, y + 0.6, at + 0.35, y + unit - 0.65), x1 - 0.05, x1 + 0.05, { axis: "x", edges: false });
    }
  }
};

/** A window: a title bar with three buttons over a pale pane, standing at `z`. */
const window_ = (
  kit: Kit,
  pane: string,
  accent: string,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  z: number,
  busy = false,
) => {
  kit.box(pane, [x0, y0, z - 1], [x1, y1, z], { bevel: 0.15 });
  front(kit, accent, z, rect(x0, y1 - 1.25, x1, y1));
  for (let i = 0; i < 3; i++) {
    const button = (part: Kit) => front(part, WHITE, z + 0.12, circle(x0 + 0.6 + i * 0.65, y1 - 0.62, 0.22), 0.08);
    if (busy && i === 0) kit.animate("blink", [x0 + 0.6, y1 - 0.62, z], button, { period: 2.2 });
    else button(kit);
  }
};

/** A machine within a machine: two windows, one before the other. */
const vm: Model = (kit, { body, accent }, _theme, { width, depth, height }) => {
  shadow(kit, 0.5, 1.5, width - 0.4, depth - 1);
  window_(kit, mix(body!, "#000000", 0.08), mix(accent!, "#ffffff", 0.3), 2, 1.6, width - 0.3, height, 3);
  window_(kit, body!, accent!, 0.3, 0, width - 1.7, height - 1.6, depth - 1.4, true);
  letters(kit, accent!, depth - 1.4, "VM", (width - 1.4) / 2, 1.3, 2.5);
};

/** A shipping container: corner posts, corrugated sides and end doors with their lock rods. */
const container: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [x1, z] = [width - 0.4, depth - 0.45];
  block(kit, mix(accent!, "#ffffff", 0.12), 0.4, 0.15, 0.45, x1, height - 0.15, z, 0.05);
  const rib = mix(accent!, "#ffffff", 0.38);
  for (let x = 1.25; x < x1 - 0.8; x += 0.95) {
    kit.box(rib, [x, 0.6, z - 0.05], [x + 0.45, height - 0.6, z + 0.18]);
    kit.box(rib, [x, height - 0.2, 0.8], [x + 0.45, height, z - 0.35]);
  }
  for (const x of [0.4, x1 - 0.45]) kit.box(body!, [x, 0, z - 0.4], [x + 0.45, height, z + 0.25]);
  for (const y of [0, height - 0.45]) kit.box(body!, [0.85, y, z - 0.1], [x1 - 0.45, y + 0.45, z + 0.22]);
  kit.animate(
    "blink",
    [1.4, height - 0.22, z],
    (lamp) => front(lamp, light!, z + 0.22, circle(1.4, height - 0.22, 0.17)),
    { period: 2.4 },
  );
  // The doors, on the right-hand end.
  const end = (colour: string, z0: number, y0: number, z1: number, y1: number, out: number) =>
    kit.box(colour, [x1 - 0.05, y0, z0], [x1 + out, y1, z1]);
  end(body!, 0.7, 0.4, z - 0.4, height - 0.4, 0.08);
  end(DARK, depth / 2 - 0.06, 0.4, depth / 2 + 0.06, height - 0.4, 0.14);
  for (const at of [1.2, 1.9, depth - 1.9, depth - 1.2]) {
    end(DARK, at - 0.08, 0.5, at + 0.08, height - 0.5, 0.25);
    end(DARK, at - 0.3, height * 0.4, at + 0.08, height * 0.4 + 0.22, 0.3);
  }
};

/** A function: a tile bearing a large lambda. */
const lambda: Model = (kit, { body, accent }, _theme, { width, depth, height }) => {
  const [mid, z] = [width / 2, depth - 0.4];
  shadow(kit, 0.6, 0.5, width - 0.6, z);
  kit.box(body!, [0.6, 0, 0.5], [width - 0.6, height, z], { bevel: 0.3 });
  front(kit, accent!, z, rounded(1.1, 0.6, width - 1.1, height - 0.6, 0.7));
  const at = (u: number, v: number) => [mid - 2.7 + u * 5.4, 1.5 + v * (height - 3)] as const;
  const glyph: Outline = [
    at(0, 0),
    at(0.24, 0),
    at(0.47, 0.46),
    at(0.72, 0),
    at(1, 0),
    at(1, 0.15),
    at(0.83, 0.15),
    at(0.43, 0.91),
    at(0.33, 1),
    at(0.06, 1),
    at(0.06, 0.84),
    at(0.25, 0.84),
    at(0.36, 0.67),
    at(0, 0),
  ];
  kit.animate("throb", [mid, height / 2, z], (mark) => front(mark, WHITE, z + 0.14, glyph.slice(0, -1), 0.1), {
    period: 3,
  });
};

/** An upright drum of `colour` from `y0` to `y1`. */
const drum = (kit: Kit, colour: string, x: number, z: number, radius: number, y0: number, y1: number) =>
  kit.cylinder(colour, [x, (y0 + y1) / 2, z], radius, y1 - y0, { sides: 48 });

/** A database: the cylinder, in three platters. */
const database: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [x, z, r] = [width / 2, depth / 2, Math.min(width, depth) / 2 - 0.35];
  shadow(kit, x - r, z - r, x + r, z + r, r);
  const unit = height / 3;
  for (let i = 0; i < 3; i++) {
    drum(kit, body!, x, z, r, i * unit, (i + 1) * unit - 0.7);
    drum(kit, accent!, x, z, r + 0.04, (i + 1) * unit - 0.7, (i + 1) * unit - 0.05);
    if (i < 2) drum(kit, DARK, x, z, r - 0.25, (i + 1) * unit - 0.05, (i + 1) * unit);
  }
  // A lamp on each platter, facing the usual view.
  const out = (r + 0.05) * Math.SQRT1_2;
  [0, 1, 2].forEach((i) => {
    const at: Point = [x + out, (i + 0.5) * unit - 0.35, z + out];
    kit.animate("blink", at, (lamp) => lamp.sphere(light!, at, 0.24, { surface: "glow", edges: false }), {
      period: 1.8 + i * 0.7,
    });
  });
  top(kit, mix(body!, "#ffffff", 0.4), height - 0.05, circle(x, z, r - 0.5, 48), 0.02);
};

/** A lightning mark in a `w` by `h` box about `(u, v)`. */
const bolt = (u: number, v: number, w: number, h: number): Outline =>
  (
    [
      [0.2, 0.5],
      [-0.5, -0.08],
      [-0.06, -0.08],
      [-0.24, -0.5],
      [0.5, 0.1],
      [0.06, 0.1],
      [0.3, 0.5],
    ] as const
  ).map(([a, b]) => [u + a * w, v + b * h] as const);

/** A cache: one squat solid cylinder struck by lightning, on top and in front. */
const cache: Model = (kit, { accent }, _theme, { width, depth, height }) => {
  const [x, z, r] = [width / 2, depth / 2 - 0.2, Math.min(width, depth) / 2 - 0.45];
  shadow(kit, x - r, z - r, x + r, z + r, r);
  drum(kit, accent!, x, z, r, 0, height - 0.6);
  drum(kit, DARK, x, z, r - 0.05, height - 0.62, height - 0.5);
  drum(kit, accent!, x, z, r, height - 0.5, height);
  top(kit, WHITE, height, bolt(x, z, r, -r * 1.6).toReversed());
  // Upright against the drum, turned to face the usual view.
  const mark = new Shape(bolt(0, height * 0.47, r * 1.45, height * 0.84).map(([u, v]) => new Vector2(u, v)));
  const plate = new ExtrudeGeometry(mark, { depth: 0.5, bevelEnabled: false }).translate(0, 0, r - 0.15);
  const lean = (r + 0.1) * Math.SQRT1_2;
  kit.animate(
    "throb",
    [x + lean, height * 0.47, z + lean],
    (part) => part.mesh(WHITE, plate.rotateY(Math.PI / 4).translate(x, 0, z), { surface: "glow" }),
    { period: 2.4 },
  );
};

/** An object-storage bucket: a tapered pail holding objects of assorted shapes. */
const bucket: Model = (kit, { body, accent }, _theme, { width, depth, height }) => {
  const [x, z, r] = [width / 2, depth / 2, Math.min(width, depth) / 2 - 0.35];
  const [low, rim] = [r * 0.66, height - 1.2];
  shadow(kit, x - low, z - low, x + low, z + low, low);
  kit.lathe(
    accent!,
    [x, 0, z],
    [
      [0, 0],
      [low, 0],
      [r - 0.2, rim],
    ],
    { sides: 48 },
  );
  kit.lathe(
    body!,
    [x, 0, z],
    [
      [r - 0.2, rim - 0.5],
      [r + 0.15, rim - 0.4],
      [r + 0.15, rim + 0.15],
      [r - 0.45, rim + 0.15],
      [r - 0.6, rim - 0.6],
      [0, rim - 0.6],
    ],
    { sides: 48 },
  );
  drum(kit, DARK, x, z, r - 0.55, rim - 0.6, rim - 0.55);
  kit.animate(
    "bob",
    [x, rim, z],
    (objects) => {
      objects.box(WHITE, [x - 2.6, rim - 1, z - 0.4], [x - 0.6, rim + 1.1, z + 1.6], { bevel: 0.1 });
      objects.sphere(WHITE, [x + 1.4, rim + 0.2, z + 0.9], 1.2);
      objects.cylinder(WHITE, [x + 0.5, rim + 0.3, z - 1.6], 1.3, 1.8, { sides: 3, top: 0 });
    },
    { period: 4 },
  );
  // The handle, resting against the back.
  kit.tube(
    DARK,
    Array.from({ length: 9 }, (_, i): Point => {
      const a = (i / 8) * Math.PI;
      return [x - Math.cos(a) * r, rim - 0.1 + Math.sin(a) * 1.1, z - Math.sin(a) * (r - 0.2)];
    }),
    0.14,
  );
};

/** A message queue: envelopes in a row down an open channel, with the way they go. */
const queue: Model = (kit, { body, accent }, _theme, { width, depth, height }) => {
  block(kit, body!, 0.3, 0, 0.3, width - 0.3, 0.8, depth - 0.3, 0.1);
  for (const z of [0.3, depth - 0.7]) kit.box(accent!, [0.3, 0.8, z], [width - 0.3, 1.5, z + 0.4]);
  // Three envelopes and room for a fourth, which they move up into over and over.
  const space = (width - 1.2) / 4;
  const envelopes = (kit: Kit) => {
    for (let i = 0; i < 3; i++) {
      const x = 0.6 + i * space;
      const [x1, z, y1] = [x + space - 0.5, depth - 1, height];
      kit.box(accent!, [x, 0.8, 1], [x1, y1, z], { bevel: 0.15 });
      const [a, b, c, d] = [x + 0.35, 2.2, x1 - 0.35, y1 - 0.9];
      front(kit, WHITE, z, rect(a, b, c, d));
      const flap = [
        [a, d],
        [(a + c) / 2, (b + d) / 2],
        [c, d],
      ] as const;
      for (let k = 0; k < 2; k++) front(kit, accent!, z + 0.12, stroke(flap[k]!, flap[k + 1]!, 0.22), 0.05);
    }
  };
  kit.animate("slide", [0, 0, 0], envelopes, { by: [space, 0, 0], period: 2.5 });
  front(kit, DARK, depth - 0.3, arrow([width - 5, 0.4], [width - 0.6, 0.4], 0.25, 0.75));
  top(kit, DARK, 0.8, arrow([width - 2.2, depth / 2], [width - 0.4, depth / 2], 0.6, 1.8));
};

/** A flat appliance with an accent top for its symbol. Returns the top's height. */
const appliance = (
  kit: Kit,
  casing: string,
  accent: string,
  light: string,
  width: number,
  depth: number,
  height: number,
) => {
  block(kit, casing, 0.3, 0, 0.3, width - 0.3, height - 0.2, depth - 0.3, 0.3);
  top(kit, accent, height - 0.2, rounded(0.7, 0.7, width - 0.7, depth - 0.7, 0.6), 0.12);
  for (let i = 1; i < 3; i++) front(kit, MID, depth - 0.3, circle(width - 1.3 - i * 0.8, 0.9, 0.22));
  const lamp: Point = [width - 1.3, 0.9, depth - 0.3];
  kit.animate("blink", lamp, (part) => front(part, light, depth - 0.3, circle(width - 1.3, 0.9, 0.22)), { period: 2 });
  return height - 0.08;
};

/** A load balancer: one way in, fanning out to three. */
const loadBalancer: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const y = appliance(kit, body!, accent!, light!, width, depth, height);
  const [from, fork, to, mid] = [1.5, width * 0.4, width - 1.3, depth / 2];
  top(kit, WHITE, y, stroke([from + 0.4, mid], [fork, mid], 0.9));
  top(kit, WHITE, y, circle(from + 0.6, mid, 1.15), 0.1);
  for (const z of [2.2, mid, depth - 2.2])
    top(kit, WHITE, y, arrow([fork, mid], [to, z], 0.85, 2.2), z === mid ? 0.09 : 0.08);
  top(kit, WHITE, y, circle(fork, mid, 0.85), 0.11);
  // A request on its way in.
  kit.animate("slide", [0, y, mid], (part) => top(part, light!, y, circle(from + 0.7, mid, 0.42), 0.16), {
    by: [fork - from - 0.7, 0, 0],
    period: 1.6,
  });
  front(kit, accent!, depth - 0.3, rect(1, 0.5, width * 0.5, 1.3));
};

/** A firewall: a brick wall. */
const firewall: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [z0, z1] = [0.35, depth - 0.35];
  shadow(kit, 0.3, z0, width - 0.3, z1);
  kit.box(accent!, [0.45, 0, z0 + 0.15], [width - 0.45, height - 0.2, z1 - 0.15]);
  const rows = 5;
  const [tall, long] = [height / rows, (width - 0.6) / 3];
  for (let row = 0; row < rows; row++) {
    for (let x = row % 2 ? -long / 2 : 0; x < width - 0.7; x += long) {
      const [from, to] = [Math.max(0.3, x + 0.3), Math.min(width - 0.3, x + 0.3 + long - 0.22)];
      kit.box(body!, [from, row * tall, z0], [to, (row + 1) * tall - 0.22, z1]);
    }
  }
  const lamp: Point = [width - 1.4, height - tall / 2 - 0.1, z1];
  kit.animate("blink", lamp, (part) => front(part, light!, z1, circle(lamp[0], lamp[1], 0.32)), { period: 1.6 });
};

/** A router: a flat disc with two arrows in and two out on top. */
const router: Model = (kit, { body, accent }, _theme, { width, depth, height }) => {
  const [x, z, r] = [width / 2, depth / 2, Math.min(width, depth) / 2 - 0.1];
  shadow(kit, x - r, z - r, x + r, z + r, r);
  drum(kit, body!, x, z, r, 0, height - 0.9);
  drum(kit, accent!, x, z, r, height - 0.9, height);
  kit.animate(
    "spin",
    [x, height, z],
    (arrows) => {
      for (const s of [-1, 1]) {
        top(arrows, WHITE, height, arrow([x + s * (r - 0.25), z], [x + s * 0.3, z], 0.85, 2.3));
        top(arrows, WHITE, height, arrow([x, z + s * 0.3], [x, z + s * (r - 0.25)], 0.85, 2.3));
      }
    },
    { period: 6 },
  );
};

/** A switch: opposing arrows on top and a row of ports along the front. */
const networkSwitch: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const y = appliance(kit, body!, accent!, light!, width, depth, height);
  [0.26, 0.42, 0.58, 0.74].forEach((at, i) => {
    const [z, ends] = [depth * at, [2, width - 2] as const];
    const [from, to] = i % 2 ? ends : ends.toReversed();
    top(kit, WHITE, y, arrow([from!, z], [to!, z], 0.55, 1.25));
  });
  const z = depth - 0.3;
  const space = (width - 4.6) / 8;
  for (let i = 0; i < 8; i++) {
    const x = 0.8 + i * space;
    front(kit, DARK, z, [
      [x, 0.5],
      [x + space - 0.3, 0.5],
      [x + space - 0.3, 2],
      [x, 2],
    ]);
    if (i % 3 === 2) front(kit, MID, z + 0.12, rect(x + 0.2, 2.3, x + space - 0.5, 2.65), 0.06);
  }
  for (const group of [0, 1]) {
    kit.animate(
      "blink",
      [width / 2, 2.5, z],
      (lamps) => {
        for (let i = group; i < 8; i += 3)
          front(lamps, light!, z + 0.12, rect(1 + i * space, 2.3, 0.3 + (i + 1) * space, 2.65), 0.06);
      },
      { period: group ? 2.3 : 1.5 },
    );
  }
};

/** A gateway: an arch with traffic passing both ways through it. */
const gateway: Model = (kit, { body, accent }, _theme, { width, depth, height }) => {
  const [mid, z0, z1] = [width / 2, 0.6, depth - 0.6];
  const [r, inner, spring] = [width / 2 - 0.4, width / 2 - 2, height - (width / 2 - 0.4)];
  shadow(kit, 0.4, z0, width - 0.4, z1);
  const curve = (radius: number) =>
    Array.from({ length: 17 }, (_, i) => {
      const a = (i / 16) * Math.PI;
      return [mid + Math.cos(a) * radius, spring + Math.sin(a) * radius] as const;
    });
  kit.slab(
    accent!,
    [[mid + r, 0], ...curve(r), [mid - r, 0], [mid - inner, 0], ...curve(inner).toReversed(), [mid + inner, 0]],
    z0,
    z1,
  );
  kit.box(body!, [mid - inner, 0, z0], [mid + inner, 0.3, z1]);
  for (const [from, to, y, by] of [
    [0.2, width - 1.2, height * 0.5, 1.1],
    [width - 0.2, 1.2, height * 0.2, -1.1],
  ] as const) {
    kit.animate(
      "slide",
      [0, y, z1],
      (part) => part.slab(WHITE, arrow([from, y], [to, y], 1.15, 2.7), z1 - 0.05, z1 + 0.5),
      { by: [by, 0, 0], period: 2 },
    );
  }
};

/** A name server: a unit headed DNS, resolving names to addresses. */
const dns: Model = (kit, { body, accent }, _theme, { width, depth, height }) => {
  const z = depth - 0.45;
  block(kit, body!, 0.4, 0, 0.45, width - 0.4, height, z, 0.25);
  front(kit, accent!, z, rect(0.8, height - 5, width - 0.8, height - 0.45));
  letters(kit, WHITE, z + 0.12, "DNS", width / 2, height - 4.25, 3);
  for (const y of [0.7, 2.2]) {
    front(kit, DARK, z, rect(1.1, y, 3.8, y + 0.8));
    front(kit, MID, z, rect(7.7, y, width - 1.1, y + 0.8));
  }
  kit.animate(
    "slide",
    [0, 0, z],
    (lookups) => {
      for (const y of [1.1, 2.6]) front(lookups, accent!, z, arrow([4.2, y], [6.3, y], 0.35, 1.2));
    },
    { by: [1.1, 0, 0], period: 1.8 },
  );
  top(kit, accent!, height, rect(1.2, 1, width - 1.2, z - 0.6));
};

/** A content delivery network: a globe ringed by edge nodes. */
const cdn: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [x, z, r] = [width / 2, depth / 2, 3.5];
  const y = height - r - 0.1;
  shadow(kit, x - r, z - r, x + r, z + r, r);
  drum(kit, body!, x, z, 2.2, 0, 0.6);
  kit.cylinder(DARK, [x, (y - r) / 2 + 0.3, z], 0.3, y - r);
  kit.sphere(accent!, [x, y, z], r, { detail: 8 });
  for (const [at, ring] of [
    [0, r],
    [-0.55, r * 0.835],
    [0.55, r * 0.835],
  ] as const) {
    kit.torus(WHITE, [x, y + at * r, z], ring + 0.02, 0.11, { surface: "glow" });
  }
  kit.animate(
    "spin",
    [x, y, z],
    (globe) => {
      for (const turn of [0, 1, 2]) {
        const a = (turn / 3) * Math.PI + Math.PI / 4;
        globe.tube(
          WHITE,
          Array.from({ length: 25 }, (_, i): Point => {
            const b = (i / 24) * Math.PI * 2;
            return [
              x + Math.cos(a) * Math.sin(b) * (r + 0.02),
              y + Math.cos(b) * (r + 0.02),
              z + Math.sin(a) * Math.sin(b) * (r + 0.02),
            ];
          }),
          0.11,
          { surface: "glow" },
        );
      }
    },
    { period: 6 },
  );
  for (const [nx, nz] of [
    [1.3, 1.3],
    [width - 1.3, 1.3],
    [1.3, depth - 1.3],
    [width - 1.3, depth - 1.3],
  ] as const) {
    kit.tube(
      DARK,
      [
        [x, 0.3, z],
        [nx, 0.3, nz],
      ],
      0.18,
    );
    kit.box(body!, [nx - 1.1, 0, nz - 1.1], [nx + 1.1, 2, nz + 1.1], { bevel: 0.15 });
    top(kit, accent!, 2, rect(nx - 0.7, nz - 0.7, nx + 0.7, nz + 0.7));
    front(kit, DARK, nz + 1.1, rect(nx - 0.7, 0.8, nx + 0.7, 1.2));
  }
  kit.animate(
    "blink",
    [x, 1, z],
    (lamps) => {
      for (const [nx, nz] of [
        [1.3, 1.3],
        [width - 1.3, 1.3],
        [1.3, depth - 1.3],
        [width - 1.3, depth - 1.3],
      ] as const) {
        front(lamps, light!, nz + 1.12, rect(nx - 0.55, 0.85, nx - 0.15, 1.15));
      }
    },
    { period: 2 },
  );
};

/** The outline of a cloud over a flat base, `grow` units outside the usual one. */
const puffs = (width: number, height: number, grow: number): Outline => {
  const [w, h] = [width - 1, height - 0.5];
  const circles = [
    [0.2, 0.3, 0.19],
    [0.39, 0.6, 0.21],
    [0.64, 0.56, 0.19],
    [0.81, 0.32, 0.18],
    [0.5, 0.32, 0.26],
  ] as const;
  const [cx, cy] = [w * 0.5, h * 0.34];
  return Array.from({ length: 96 }, (_, i) => {
    const a = (i / 96) * Math.PI * 2;
    const [du, dv] = [Math.cos(a), Math.sin(a)];
    let far = 0;
    for (const [u, v, r] of circles) {
      const [ou, ov, radius] = [u * w - cx, v * h - cy, r * w + grow];
      const along = du * ou + dv * ov;
      const inside = along * along - (ou * ou + ov * ov - radius * radius);
      if (inside > 0) far = Math.max(far, along + Math.sqrt(inside));
    }
    return [0.5 + cx + du * far, Math.max(0.5 - grow, cy + dv * far)] as const;
  });
};

const cloud: Model = (kit, { body, accent }, _theme, { width, depth, height }) => {
  shadow(kit, 1.5, 0.6, width - 1.5, depth - 0.6);
  // Afloat: raised enough that it never dips into the ground.
  const lifted = (grow: number) => puffs(width, height - 0.5, grow).map(([u, v]) => [u, v + 0.5] as const);
  kit.animate(
    "bob",
    [width / 2, height / 2, depth / 2],
    (float) => {
      float.slab(accent!, lifted(0.45), 0.6, depth - 0.7);
      front(float, mix(body!, "#ffffff", 0.6), depth - 0.7, lifted(-0.3), 0.12);
    },
    { period: 5 },
  );
};

/** A person: head and shoulders, the usual pictogram. */
const user: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [mid, z0, z1] = [width / 2, depth / 2 - 1.2, depth / 2 + 1.2];
  block(kit, body!, 0.8, 0, 0.6, width - 0.8, 0.6, depth - 0.6, 0.15);
  const [wide, neck] = [3.8, height - 5.2];
  const shoulders: Outline = [
    [mid + wide, 0.6],
    ...Array.from({ length: 17 }, (_, i) => {
      const a = (i / 16) * Math.PI;
      return [mid + Math.cos(a) * wide, neck - 2.6 + Math.sin(a) * 2.6] as const;
    }),
    [mid - wide, 0.6],
  ];
  kit.slab(accent!, shoulders, z0, z1);
  kit.cylinder(accent!, [mid, height - 2.4, depth / 2], 2.4, z1 - z0, { axis: "z", sides: 48 });
  // Online.
  const at = [mid + 1.9, neck - 1.6] as const;
  kit.animate(
    "throb",
    [...at, z1],
    (dot) => {
      front(dot, WHITE, z1, circle(...at, 0.85), 0.08);
      front(dot, light!, z1 + 0.1, circle(...at, 0.6), 0.08);
    },
    { period: 2.5 },
  );
};

/** A screen's contents on an upright face: a title bar and a few lines. */
const page = (kit: Kit, accent: string, z: number, x0: number, y0: number, x1: number, y1: number) => {
  front(kit, mix(accent, "#ffffff", 0.8), z, rect(x0, y0, x1, y1));
  front(kit, accent, z + 0.12, rect(x0, y1 - 1, x1, y1), 0.05);
  for (let i = 0; i < 3; i++)
    front(kit, accent, z + 0.12, rect(x0 + 0.6, y1 - 2.1 - i, x1 - 0.8 - (i % 2) * 2, y1 - 1.65 - i), 0.05);
  // The cursor, after the last line.
  const cursor = x1 - 0.35;
  kit.animate(
    "blink",
    [cursor, y1 - 3.9, z],
    (part) => front(part, DARK, z + 0.12, rect(cursor - 0.25, y1 - 4.2, cursor + 0.15, y1 - 3.55), 0.07),
    { period: 1.5 },
  );
};

/** A desktop: monitor on its stand, keyboard and mouse. */
const client: Model = (kit, { body, accent }, _theme, { width, depth, height }) => {
  shadow(kit, 0.6, 0.8, width - 0.6, 4);
  kit.box(body!, [width / 2 - 1.8, 0, 0.8], [width / 2 + 1.8, 0.35, 3.8], { bevel: 0.1 });
  kit.box(MID, [width / 2 - 0.7, 0.3, 1.4], [width / 2 + 0.7, 3.2, 2]);
  kit.box(body!, [0.4, 2.8, 1.9], [width - 0.4, height, 2.8], { bevel: 0.2 });
  front(kit, DARK, 2.8, rect(0.65, 3.05, width - 0.65, height - 0.25), 0.06);
  page(kit, accent!, 2.9, 0.9, 3.5, width - 0.9, height - 0.5);
  kit.box(body!, [0.6, 0, depth - 2.8], [width - 2.6, 0.5, depth - 0.4], { bevel: 0.15 });
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 8; i++)
      top(kit, DARK, 0.5, rect(0.95 + i * 0.77, depth - 2.5 + row * 0.65, 1.5 + i * 0.77, depth - 2.05 + row * 0.65));
  }
  kit.sphere(body!, [width - 1.2, 0.2, depth - 1.5], 1, { scale: [0.7, 0.6, 1.05] });
};

/** A laptop: the keyboard deck and the screen hinged up behind it. */
const laptop: Model = (kit, { body, accent }, _theme, { width, depth, height }) => {
  const [hinge, lean] = [2.2, 1.5];
  block(kit, body!, 0.5, 0, hinge, width - 0.5, 0.6, depth - 0.3, 0.15);
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 9; i++)
      top(kit, DARK, 0.6, rect(1.1 + i * 0.88, hinge + 0.5 + row * 0.75, 1.75 + i * 0.88, hinge + 1 + row * 0.75));
  }
  top(kit, MID, 0.6, rect(width / 2 - 1.3, depth - 2, width / 2 + 1.3, depth - 0.7));
  /** A slice of the leaning lid from `v0` to `v1` of its height, `z0` to `z1` deep. */
  const lid = (colour: string, x0: number, x1: number, v0: number, v1: number, z0: number, z1: number, flat = true) => {
    const at = (v: number, z: number) => [hinge - lean * v + z, 0.4 + v * (height - 0.4)] as const;
    kit.slab(colour, [at(v0, z0), at(v0, z1), at(v1, z1), at(v1, z0)], x0, x1, {
      axis: "x",
      ...(flat && { surface: "glow" as const, edges: false }),
    });
  };
  lid(body!, 0.5, width - 0.5, 0, 1, -0.45, 0, false);
  lid(DARK, 0.75, width - 0.75, 0.06, 0.96, -0.05, 0.06);
  lid(mix(accent!, "#ffffff", 0.8), 1.05, width - 1.05, 0.11, 0.91, 0, 0.12);
  lid(accent!, 1.05, width - 1.05, 0.77, 0.91, 0.05, 0.16);
  [0.58, 0.42, 0.26].forEach((v, i) => {
    lid(accent!, 1.6, width - 1.8 - (i % 2) * 2, v, v + 0.07, 0.05, 0.16);
  });
  const cursor = width - 1.5;
  kit.animate(
    "blink",
    [cursor, height * 0.3, hinge],
    (part) => {
      const at = (v: number, z: number) => [hinge - lean * v + z, 0.4 + v * (height - 0.4)] as const;
      part.slab(DARK, [at(0.24, 0.05), at(0.24, 0.18), at(0.36, 0.18), at(0.36, 0.05)], cursor, cursor + 0.35, {
        axis: "x",
        surface: "glow",
        edges: false,
      });
    },
    { period: 1.5 },
  );
};

/** A smartphone, upright. */
const phone: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [z0, z] = [depth / 2 - 0.5, depth / 2 + 0.4];
  shadow(kit, 0.4, z0, width - 0.4, z);
  kit.slab(body!, rounded(0.4, 0, width - 0.4, height, 0.9), z0, z);
  front(kit, DARK, z, rounded(0.6, 0.2, width - 0.6, height - 0.2, 0.75), 0.06);
  front(kit, mix(accent!, "#ffffff", 0.8), z + 0.06, rect(0.9, 1.2, width - 0.9, height - 1.2), 0.06);
  front(kit, WHITE, z + 0.06, rect(width / 2 - 0.7, height - 0.85, width / 2 + 0.7, height - 0.55), 0.06);
  front(kit, WHITE, z + 0.06, rect(width / 2 - 0.9, 0.55, width / 2 + 0.9, 0.85), 0.06);
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 2; i++)
      front(
        kit,
        accent!,
        z + 0.14,
        rounded(1.3 + i * 1.9, 2.1 + row * 1.8, 2.8 + i * 1.9, 3.4 + row * 1.8, 0.35),
        0.05,
      );
  }
  // A notification on the top right app.
  kit.animate("throb", [4.7, 7, z], (badge) => front(badge, light!, z + 0.2, circle(4.7, 7, 0.5), 0.06), {
    period: 1.8,
  });
};

export const models: Readonly<Record<string, Model>> = {
  server,
  vm,
  container,
  function: lambda,
  database,
  cache,
  bucket,
  queue,
  "load-balancer": loadBalancer,
  firewall,
  router,
  switch: networkSwitch,
  gateway,
  dns,
  cdn,
  cloud,
  user,
  client,
  laptop,
  phone,
  ...gadgets,
};
