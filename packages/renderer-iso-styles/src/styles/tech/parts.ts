/**
 * What this style's hardware is made of: smooth rounded slabs and pucks,
 * gradient glass, dark screens with glowing readouts, and silver pins.
 */
import { BufferGeometry, Color, Float32BufferAttribute, Matrix4, Shape, ShapeGeometry, Vector2 } from "three";
import type { Kit, Options, Point } from "../../kit.ts";
import { mix } from "../../mix.ts";

export const DARK = "#1d1c31";
export const SILVER = "#aaaab8";
export const SHELL = "#eceaf0";
export const RECESS = "#cdcbd8";
export const INK = "#8f8da6";
export const WHITE = "#ffffff";
export const CYAN = "#6ee7ff";
export const MAGENTA = "#e26bff";

/** What glass and light run into from `colour`: its neighbour round the wheel, which for blue is violet. */
export const violet = (colour: string) => {
  // Part of the short way there, so that green runs to teal and red to rose, never through mud.
  const away = ((0.76 - new Color(colour).getHSL({ h: 0, s: 0, l: 0 }).h + 1.5) % 1) - 0.5;
  return `#${new Color(colour).offsetHSL(Math.max(-0.11, Math.min(0.11, away)), 0.02, -0.07).getHexString()}`;
};

interface Round {
  /** Radius of the corners seen from above. */
  readonly r?: number;
  /** Radius of the top edge. */
  readonly b?: number;
}

/** A rounded rectangle extruded upwards with a soft top edge, centred on x and z, from y 0. */
export const slabGeometry = (width: number, height: number, depth: number, { r = 0.8, b = 0.25 }: Round = {}) => {
  const bevel = Math.max(0.01, Math.min(b, height / 2, width / 2.2, depth / 2.2));
  const radius = Math.max(bevel, Math.min(r, width / 2, depth / 2));
  const low = Math.min(bevel, 0.12);

  /** Each corner's points, as its centre and the way out from it. */
  const outline: { cx: number; cz: number; x: number; z: number }[] = [];
  const steps = Math.max(3, Math.min(8, Math.ceil(radius * 3)));
  for (const [sx, sz, quarter] of [
    [1, 1, 0],
    [-1, 1, 1],
    [-1, -1, 2],
    [1, -1, 3],
  ] as const) {
    for (let i = 0; i <= steps; i++) {
      const a = ((quarter + i / steps) * Math.PI) / 2;
      outline.push({ cx: sx * (width / 2 - radius), cz: sz * (depth / 2 - radius), x: Math.cos(a), z: Math.sin(a) });
    }
  }
  /** Rings from the bottom up: how far in, how high, and the normal out and up. */
  const rings: [number, number, number, number][] = [];
  for (let i = 0; i <= 2; i++) {
    const a = (i / 2) * (Math.PI / 2);
    rings.push([low * (1 - Math.sin(a)), low * (1 - Math.cos(a)), Math.sin(a), -Math.cos(a)]);
  }
  for (let i = 0; i <= 4; i++) {
    const a = (i / 4) * (Math.PI / 2);
    rings.push([bevel * (1 - Math.cos(a)), height - bevel * (1 - Math.sin(a)), Math.cos(a), Math.sin(a)]);
  }

  const positions: number[] = [];
  const normals: number[] = [];
  const index: number[] = [];
  const count = outline.length;
  for (const [inset, y, out, up] of rings) {
    for (const { cx, cz, x, z } of outline) {
      positions.push(cx + x * (radius - inset), y, cz + z * (radius - inset));
      normals.push(x * out, up, z * out);
    }
  }
  for (let ring = 0; ring + 1 < rings.length; ring++) {
    for (let i = 0; i < count; i++) {
      const [a, b2] = [ring * count + i, ring * count + ((i + 1) % count)];
      index.push(a, a + count, b2, b2, a + count, b2 + count);
    }
  }
  for (const [ring, y, up] of [
    [0, 0, -1],
    [rings.length - 1, height, 1],
  ] as const) {
    const centre = positions.length / 3;
    positions.push(0, y, 0);
    normals.push(0, up, 0);
    const first = positions.length / 3;
    for (let i = 0; i < count; i++) {
      positions.push(...positions.slice((ring * count + i) * 3, (ring * count + i) * 3 + 3));
      normals.push(0, up, 0);
    }
    for (let i = 0; i < count; i++) {
      const [a, c] = [first + i, first + ((i + 1) % count)];
      index.push(...(up > 0 ? [centre, c, a] : [centre, a, c]));
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geometry.setIndex(index);
  return geometry;
};

/** A slab between two corners. */
export const slab = (kit: Kit, colour: string, min: Point, max: Point, options: Options & Round = {}) => {
  const geometry = slabGeometry(max[0] - min[0], max[1] - min[1], max[2] - min[2], options);
  kit.mesh(colour, geometry.translate((min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2), options);
};

/** A slab standing up, its broad faces to the front and back: `b` rounds its front edge. */
export const upright = (kit: Kit, colour: string, min: Point, max: Point, options: Options & Round = {}) => {
  const geometry = slabGeometry(max[0] - min[0], max[2] - min[2], max[1] - min[1], options).rotateX(Math.PI / 2);
  kit.mesh(colour, geometry.translate((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, min[2]), options);
};

/** A round puck with a soft top edge, standing on `at`. */
export const puck = (
  kit: Kit,
  colour: string,
  at: Point,
  radius: number,
  height: number,
  options: Options & { b?: number; top?: number; sides?: number } = {},
) => {
  const far = options.top ?? radius;
  const b = Math.min(options.b ?? 0.3, height / 2, far / 2);
  const profile: [number, number][] = [
    [0, 0],
    [radius - 0.1, 0],
    [radius, 0.1],
  ];
  for (let i = 0; i <= 5; i++) {
    const a = (i / 5) * (Math.PI / 2);
    profile.push([far - b * (1 - Math.cos(a)), height - b * (1 - Math.sin(a))]);
  }
  profile.push([0, height]);
  kit.lathe(colour, at, profile, { sides: 40, ...options });
};

/** Glass shading from violet into `colour`, towards the back right, with a gloss across it. */
export const glass = (kit: Kit, colour: string, min: Point, max: Point, { r = 0.6, b = 0.3 }: Round = {}) => {
  slab(kit, violet(colour), min, max, { r, b, fade: { colour, along: [1, 0.2, -0.7] } });
  const [x0, z0, x1, z1] = [min[0] + b + 0.15, min[2] + b + 0.15, max[0] - b - 0.15, max[2] - b - 0.15];
  const [w, d] = [x1 - x0, z1 - z0];
  if (w < 1 || d < 1) return;
  // The gloss: a soft stripe and a thin one beside it.
  onTop(kit, [0, max[1], 0], (draw) => {
    for (const [a, c] of [
      [0.1, 0.34],
      [0.4, 0.45],
    ] as const) {
      draw.poly(
        WHITE,
        [
          [x0 + w * a, -z0 - d],
          [x0 + w * c, -z0 - d],
          [x0 + w * (c + 0.3), -z0],
          [x0 + w * (a + 0.3), -z0],
        ],
        1,
        "glass",
      );
    }
  });
};

/** A flat drawing on a surface, in its own `u` (right) and `v` (up) from where it is placed. */
export interface Flat {
  rect(
    colour: string,
    u0: number,
    v0: number,
    u1: number,
    v1: number,
    layer?: number,
    surface?: Options["surface"],
  ): void;
  poly(
    colour: string,
    points: readonly (readonly [number, number])[],
    layer?: number,
    surface?: Options["surface"],
  ): void;
  /** Turns are fractions of a circle, anticlockwise from the right. */
  ring(
    colour: string,
    u: number,
    v: number,
    inner: number,
    outer: number,
    layer?: number,
    from?: number,
    to?: number,
  ): void;
  dot(colour: string, u: number, v: number, radius: number, layer?: number): void;
  /** A round-cornered rectangle. */
  tile(
    colour: string,
    u0: number,
    v0: number,
    u1: number,
    v1: number,
    radius: number,
    layer?: number,
    surface?: Options["surface"],
  ): void;
  /** A line of even width through `points`. */
  path(colour: string, points: readonly (readonly [number, number])[], width: number, layer?: number): void;
}

export const flat = (kit: Kit, matrix: Matrix4, draw: (flat: Flat) => void, lit: Options["surface"] = "glow") => {
  const put = (colour: string, geometry: BufferGeometry, layer = 0, surface = lit) => {
    geometry.translate(0, 0, 0.03 + layer * 0.025).applyMatrix4(matrix);
    kit.mesh(colour, geometry, { surface, edges: false });
  };
  const shaped = (points: readonly (readonly [number, number])[]) =>
    new ShapeGeometry(new Shape(points.map(([u, v]) => new Vector2(u, v))), 8);
  const sheet: Flat = {
    rect(colour, u0, v0, u1, v1, layer, surface) {
      put(
        colour,
        shaped([
          [u0, v0],
          [u1, v0],
          [u1, v1],
          [u0, v1],
        ]),
        layer,
        surface,
      );
    },
    poly(colour, points, layer, surface) {
      put(colour, shaped(points), layer, surface);
    },
    ring(colour, u, v, inner, outer, layer, from = 0, to = 1) {
      const steps = Math.max(3, Math.ceil((to - from) * 32));
      const angles = Array.from({ length: steps + 1 }, (_, i) => (from + ((to - from) * i) / steps) * Math.PI * 2);
      const at = (r: number, a: number): [number, number] => [u + Math.cos(a) * r, v + Math.sin(a) * r];
      for (let i = 0; i < steps; i++) {
        put(
          colour,
          shaped([at(inner, angles[i]!), at(outer, angles[i]!), at(outer, angles[i + 1]!), at(inner, angles[i + 1]!)]),
          layer,
        );
      }
    },
    dot(colour, u, v, radius, layer) {
      put(
        colour,
        shaped(
          Array.from({ length: 14 }, (_, i) => [u + Math.cos(i * 0.449) * radius, v + Math.sin(i * 0.449) * radius]),
        ),
        layer,
      );
    },
    tile(colour, u0, v0, u1, v1, radius, layer, surface) {
      const r = Math.min(radius, (u1 - u0) / 2, (v1 - v0) / 2);
      const corners = [
        [u1 - r, v1 - r, 0],
        [u0 + r, v1 - r, 1],
        [u0 + r, v0 + r, 2],
        [u1 - r, v0 + r, 3],
      ] as const;
      const points = corners.flatMap(([u, v, quarter]) =>
        Array.from({ length: 5 }, (_, i): [number, number] => {
          const a = ((quarter + i / 4) * Math.PI) / 2;
          return [u + Math.cos(a) * r, v + Math.sin(a) * r];
        }),
      );
      put(colour, shaped(points), layer, surface);
    },
    path(colour, points, width, layer) {
      for (let i = 1; i < points.length; i++) {
        const [[au, av], [bu, bv]] = [points[i - 1]!, points[i]!];
        const length = Math.hypot(bu - au, bv - av) || 1;
        const [du, dv] = [((bu - au) / length) * (width / 2), ((bv - av) / length) * (width / 2)];
        put(
          colour,
          shaped([
            [au - du + dv, av - dv - du],
            [bu + du + dv, bv + dv - du],
            [bu + du - dv, bv + dv + du],
            [au - du - dv, av - dv + du],
          ]),
          layer,
        );
      }
    },
  };
  draw(sheet);
};

/** On a face towards the front; `u` is x, `v` is y. */
export const onFront = (kit: Kit, at: Point, draw: (flat: Flat) => void) =>
  flat(kit, new Matrix4().makeTranslation(...at), draw);
/** On a face towards the right; `u` runs towards the back. */
export const onRight = (kit: Kit, at: Point, draw: (flat: Flat) => void) =>
  flat(kit, new Matrix4().makeRotationY(Math.PI / 2).setPosition(...at), draw);
/** On a face looking up; `u` is x, `v` runs towards the back. */
export const onTop = (kit: Kit, at: Point, draw: (flat: Flat) => void) =>
  flat(kit, new Matrix4().makeRotationX(-Math.PI / 2).setPosition(...at), draw);

/** A dark screen's glowing readouts, filling `w` by `h` about the origin: a dial, bars and a trace. */
export const readout = (draw: Flat, w: number, h: number, colour: string, from = 2) => {
  const [x, y] = [-w / 2, -h / 2];
  const r = Math.min(h * 0.3, w * 0.17);
  const [cu, cv] = [x + w * 0.24, y + h * 0.54];
  draw.ring(mix(colour, DARK, 0.55), cu, cv, r * 0.66, r, from);
  draw.ring(MAGENTA, cu, cv, r * 0.66, r, from + 1, 0.05, 0.45);
  draw.ring(CYAN, cu, cv, r * 0.66, r, from + 1, 0.45, 0.82);
  draw.dot(colour, cu, cv, r * 0.28, from);
  [0.3, 0.55, 0.42, 0.72, 0.6].forEach((tall, i) => {
    const u = x + w * (0.48 + i * 0.095);
    draw.rect(i % 2 ? MAGENTA : colour, u, y + h * 0.14, u + w * 0.055, y + h * (0.14 + tall * 0.55), from);
  });
  const trace: [number, number][] = [
    [0.48, 0.72],
    [0.58, 0.85],
    [0.68, 0.7],
    [0.8, 0.88],
    [0.92, 0.78],
  ];
  draw.path(
    CYAN,
    trace.map(([u, v]) => [x + w * u, y + h * v]),
    Math.max(0.08, h * 0.04),
    from,
  );
  for (let i = 0; i < 3; i++) draw.dot(i ? colour : CYAN, x + w * (0.08 + i * 0.07), y + h * 0.89, h * 0.035, from);
};

/** A row of little lamps, `gap` apart from `at`, along a face towards the front. */
export const lamps = (kit: Kit, colour: string, [x, y, z]: Point, count: number, gap = 0.55) => {
  onFront(kit, [x, y, z], (draw) => {
    for (let i = 0; i < count; i++) draw.dot(i === 0 ? CYAN : i === 1 ? MAGENTA : colour, i * gap, 0, 0.16);
  });
};

/** Silver connector pins with a soldered foot, out of one side of a module, from `from` to `to`. */
export const pins = (
  kit: Kit,
  side: "front" | "back" | "left" | "right",
  edge: number,
  from: number,
  to: number,
  count: number,
  y = 0.45,
) => {
  const out = side === "front" || side === "right" ? 1 : -1;
  const across = side === "front" || side === "back";
  for (let i = 0; i < count; i++) {
    const at = count === 1 ? (from + to) / 2 : from + ((to - from) * i) / (count - 1);
    const point = (away: number, up: number): Point =>
      across ? [at, up, edge + out * away] : [edge + out * away, up, at];
    kit.cylinder(SILVER, point(0.25, y), 0.17, 0.6, { axis: across ? "z" : "x", sides: 8 });
    puck(kit, SILVER, point(0.55, 0), 0.24, 0.2, { sides: 10, b: 0.08 });
    kit.cylinder(SILVER, point(0.55, y / 2), 0.11, y, { sides: 8 });
  }
};

/** The white tray most modules sit on, with pins to its front and sides. Returns its top. */
export const tray = (kit: Kit, colour: string, width: number, depth: number, height = 1.2) => {
  slab(kit, colour, [0.6, 0, 0.6], [width - 0.6, height, depth - 0.6], { r: 1, b: 0.35 });
  const count = (side: number) => Math.max(2, Math.min(5, Math.floor((side - 3) / 1.3)));
  pins(kit, "front", depth - 0.6, 2, width - 2, count(width));
  pins(kit, "left", 0.6, 2, depth - 2, Math.max(2, count(depth) - 1));
  return height;
};

/** A dark well let into a surface, with a lit edge. */
export const well = (kit: Kit, colour: string, x0: number, z0: number, x1: number, z1: number, y: number, r = 0.6) => {
  onTop(kit, [0, y, 0], (draw) => {
    draw.tile(RECESS, x0 - 0.3, -z1 - 0.3, x1 + 0.3, -z0 + 0.3, r + 0.2, 0, "solid");
    draw.tile(colour, x0, -z1, x1, -z0, r, 1);
  });
};
