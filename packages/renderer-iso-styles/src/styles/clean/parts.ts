/** What this style's appliances are made of: soft-edged casings, little feet, screens, slots and buttons. */
import { ExtrudeGeometry, Shape, Vector2 } from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import type { Kit, Point } from "../../kit.ts";

export const CASE = "#efedea";
export const STONE = "#cdc8c2";
export const TAUPE = "#a29b95";
export const DARK = "#474b54";
export const DEEP = "#2b2f38";
export const STEEL = "#4a74a8";
export const PALE = "#a7bedd";
export const NAVY = "#2f4f7c";
export const GLASS = "#7fa3a0";

/** A face to decorate: `u` runs along it, `v` up it (back to front on a top), `out` off it. */
export type Face = (u: number, v: number, out: number) => Point;
export const front =
  (z: number): Face =>
  (u, v, out) => [u, v, z + out];
export const right =
  (x: number): Face =>
  (u, v, out) => [x + out, v, u];
export const top =
  (y: number): Face =>
  (u, v, out) => [u, y + out, v];

/** A thin plate standing off a face. */
export const patch = (
  kit: Kit,
  colour: string,
  face: Face,
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  out = 0.1,
  surface: "solid" | "glow" = "solid",
) => {
  const [a, b] = [face(u0, v0, -0.05), face(u1, v1, out)];
  const min = a.map((value, i) => Math.min(value, b[i]!)) as unknown as Point;
  const max = a.map((value, i) => Math.max(value, b[i]!)) as unknown as Point;
  kit.box(colour, min, max, { bevel: Math.min(0.07, out / 2), surface });
};

/** A round button or lamp on a face. */
export const dot = (
  kit: Kit,
  colour: string,
  face: Face,
  u: number,
  v: number,
  radius: number,
  out = 0.14,
  surface: "solid" | "glow" = "solid",
) => {
  const [a, b] = [face(u, v, 0), face(u, v, 1)];
  const axis = a[0] !== b[0] ? "x" : a[1] !== b[1] ? "y" : "z";
  kit.cylinder(colour, face(u, v, out / 2), radius, out + 0.02, { axis, sides: 16, surface });
};

/** A row of dark slots. */
export const slots = (
  kit: Kit,
  face: Face,
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  count: number,
  colour = TAUPE,
) => {
  const step = (v1 - v0) / count;
  for (let i = 0; i < count; i++) patch(kit, colour, face, u0, v0 + i * step, u1, v0 + i * step + step * 0.45, 0.04);
};

/** Lamps that come and go together. */
export const winking = (kit: Kit, period: number, draw: (lamps: Kit) => void) =>
  kit.animate("blink", [0, 0, 0], draw, { period });

/** A display in a dark bezel, with a title, a few bars and lines on it. */
export const screen = (
  kit: Kit,
  face: Face,
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  accent: string,
  light: string,
  chart = true,
) => {
  patch(kit, DEEP, face, u0, v0, u1, v1, 0.18);
  const [w, h] = [u1 - u0, v1 - v0];
  const rect = (colour: string, a: number, b: number, c: number, d: number, out = 0.22) =>
    patch(kit, colour, face, u0 + a * w, v0 + b * h, u0 + c * w, v0 + d * h, out, "glow");
  rect(accent, 0.08, 0.1, 0.92, 0.9, 0.2);
  if (!chart) return;
  rect(PALE, 0.15, 0.73, 0.55, 0.8);
  [0.22, 0.38, 0.3].forEach((tall, i) => {
    rect(CASE, 0.16 + i * 0.11, 0.2, 0.23 + i * 0.11, 0.2 + tall);
  });
  // The newest reading.
  winking(kit, 2, (live) =>
    patch(live, light, face, u0 + 0.49 * w, v0 + 0.2 * h, u0 + 0.56 * w, v0 + 0.66 * h, 0.22, "glow"),
  );
  for (let i = 0; i < 3; i++) rect(PALE, 0.64, 0.24 + i * 0.14, 0.85 - (i % 2) * 0.07, 0.3 + i * 0.14);
};

/** A bar handle on two stubs. */
export const handle = (kit: Kit, face: Face, u0: number, v0: number, u1: number, v1: number, colour = DARK) => {
  patch(kit, colour, face, u0, v0, u0 + 0.22, v0 + 0.22, 0.4);
  patch(kit, colour, face, u1 - 0.22, v1 - 0.22, u1, v1, 0.4);
  const [a, b] = [face(u0, v0, 0.3), face(u1, v1, 0.55)];
  const min = a.map((value, i) => Math.min(value, b[i]!)) as unknown as Point;
  const max = a.map((value, i) => Math.max(value, b[i]!)) as unknown as Point;
  kit.box(colour, min, max, { bevel: 0.1 });
};

/** A rounded rectangle as `[x, z]` points. */
export const rounded = (x0: number, z0: number, x1: number, z1: number, radius: number): [number, number][] => {
  const r = Math.max(0.01, Math.min(radius, (x1 - x0) / 2, (z1 - z0) / 2));
  const corners = [
    [x1 - r, z1 - r, 0],
    [x0 + r, z1 - r, 1],
    [x0 + r, z0 + r, 2],
    [x1 - r, z0 + r, 3],
  ] as const;
  return corners.flatMap(([x, z, quarter]) =>
    Array.from({ length: 7 }, (_, i): [number, number] => {
      const a = ((quarter + i / 6) * Math.PI) / 2;
      return [x + Math.cos(a) * r, z + Math.sin(a) * r];
    }),
  );
};

/** A faint soft contact shadow: a few sheer layers, each wider than the last, leaning away from the light. */
export const shadow = (kit: Kit, x0: number, z0: number, x1: number, z1: number, radius = 1, y = 0.015) => {
  [-0.1, 0.12, 0.34, 0.58].forEach((grow, i) => {
    const outline = rounded(x0 - grow + 0.2, z0 - grow - 0.1, x1 + grow + 0.35, z1 + grow - 0.05, radius + grow);
    kit.prism("#4a4440", outline, y + i * 0.002, y + i * 0.002 + 0.001, { surface: "glass" });
  });
};

/** Four little feet under a casing that starts at height `FOOT`. */
export const FOOT = 0.45;
export const feet = (kit: Kit, x0: number, z0: number, x1: number, z1: number) => {
  shadow(kit, x0, z0, x1, z1);
  for (const x of [x0 + 0.55, x1 - 0.55]) {
    for (const z of [z0 + 0.55, z1 - 0.55]) kit.cylinder(DARK, [x, FOOT / 2, z], 0.34, FOOT + 0.05, { sides: 12 });
  }
};

/** An outline of `[u, v]` points extruded from `from` to `to` along z, with its edges gently bevelled. */
export const soft = (
  kit: Kit,
  colour: string,
  outline: readonly (readonly [number, number])[],
  from: number,
  to: number,
  bevel = 0.3,
  surface: "solid" | "glow" = "solid",
) => {
  const shape = new Shape(outline.map(([u, v]) => new Vector2(u, v)));
  const geometry = new ExtrudeGeometry(shape, {
    depth: to - from - 2 * bevel,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 2,
    curveSegments: 10,
  });
  // Smooth round its curves; the true corners stay crisp.
  kit.mesh(colour, toCreasedNormals(geometry.translate(0, 0, from + bevel), Math.PI / 5), { surface });
  geometry.dispose();
};

/** A turned part with softened rims: a disc or drum standing from `y0` to `y1`. */
export const drum = (
  kit: Kit,
  colour: string,
  x: number,
  z: number,
  radius: number,
  y0: number,
  y1: number,
  bevel = 0.25,
) => {
  const b = Math.min(bevel, (y1 - y0) / 2);
  kit.lathe(
    colour,
    [x, 0, z],
    [
      [0, y0],
      [radius - b, y0],
      [radius - b * 0.3, y0 + b * 0.3],
      [radius, y0 + b],
      [radius, y1 - b],
      [radius - b * 0.3, y1 - b * 0.3],
      [radius - b, y1],
      [0, y1],
    ],
    { sides: 40 },
  );
};
