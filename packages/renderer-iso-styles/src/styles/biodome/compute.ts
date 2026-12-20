/** Server, virtual machine, container and function. */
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
  porthole,
  rounded,
  SAGE,
  screen,
  side,
  SLATE,
  slots,
  soft,
  vine,
} from "./parts.ts";

/** A tall pod of stacked drawers under a planted roof. */
export const server: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [x1, z1] = [width - 0.35, depth - 0.5];
  plinth(kit, width, depth, 0.8, SAGE, 0.1);
  pod(kit, body!, [0.35, 0.8, 0.45], [x1, height - 1.4, z1], 1);
  const face = front(z1);
  for (let i = 0; i < 3; i++) {
    const y = 1.2 + i * 1.35;
    plate(kit, SAGE, face, 1, y, x1 - 0.7, y + 1.05, 0.3, 0.14);
    plate(kit, DARK, face, 1.3, y + 0.42, 2.5, y + 0.66, 0.1, 0.2);
  }
  lamps(
    kit,
    face,
    [
      [x1 - 1.25, 1.72],
      [x1 - 1.25, 4.42],
    ],
    0.28,
    accent!,
    1.5,
  );
  lamps(kit, face, [[x1 - 1.25, 3.07]], 0.28, light!, 2.4);
  screen(kit, face, 1, 5.3, x1 - 0.7, height - 1.8, light);
  bubbles(kit, [face.at(2.4, 5.8, 0.4), face.at(x1 - 2, 6.1, 0.4)], (height - 7.6) / 3, 1.5);
  const flank = side(x1);
  porthole(kit, flank, depth / 2, height - 3.3, 1.35, light);
  slots(kit, flank, 1.4, 1.5, z1 - 0.9, 4);
  pod(kit, accent!, [0.2, height - 1.4, 0.3], [width - 0.2, height - 0.8, depth - 0.35], 1.1);
  moss(kit, width / 2, height - 0.8, depth / 2, width * 0.36, depth * 0.32, 3);
  bush(kit, 1.7, height - 0.9, 1.9, 0.85, 4);
  vine(kit, face, x1 - 0.35, height - 1.3, 2.6, 2, 0.3);
};

/** A glass dome on a base, a little machine living inside it. */
export const vm: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [cx, cz] = [width / 2, depth / 2];
  plinth(kit, width, depth, 2, body, 0.2);
  const face = front(depth - 0.2);
  plate(kit, accent!, face, 1.6, 0.45, 4.2, 1.5, 0.3);
  lamps(kit, face, [[5.1, 1]], 0.3, light!, 1.5);
  lamps(kit, face, [[5.9, 1]], 0.3, accent!, 2.3);
  slots(kit, side(width - 0.2), 2, 0.6, depth - 2, 3, 0.4);
  moss(kit, cx - 1, 2, cz + 0.8, 1.9, 1.5, 7);
  // The guest.
  kit.animate(
    "bob",
    [0, 0, 0],
    (guest) => {
      pod(guest, accent!, [cx - 1.6, 2.25, cz - 1.4], [cx + 1.6, 5.25, cz + 1.2], 0.7);
      screen(guest, front(cz + 1.2), cx - 1.2, 3.05, cx + 1.2, 4.75, light);
    },
    { period: 3.5 },
  );
  bush(kit, cx + 2, 2, cz - 1.2, 0.9, 8);
  bush(kit, cx - 2.3, 2, cz + 0.6, 0.65, 2);
  const r = Math.min(cx, cz) - 0.55;
  const dome = Array.from({ length: 8 }, (_, i): [number, number] => {
    const a = (i / 7) * (Math.PI / 2);
    return [Math.max(0.05, Math.cos(a) * r), Math.sin(a) * (height - 2.3)];
  });
  kit.lathe("#bfe9e4", [cx, 2, cz], dome, { surface: "glass", edges: false, sides: 28 });
  kit.torus(HULL, [cx, 2.1, cz], r, 0.24);
  for (const axis of ["x", "z"] as const) {
    const arch = Array.from({ length: 17 }, (_, i): [number, number, number] => {
      const a = (i / 16) * Math.PI;
      const [u, v] = [Math.cos(a) * r, 2 + Math.sin(a) * (height - 2.3)];
      return axis === "x" ? [cx + u, v, cz] : [cx, v, cz + u];
    });
    kit.line(arch);
  }
  kit.cylinder(accent!, [cx, height - 0.25, cz], 0.8, 0.45, soft(accent!));
};

/** A cargo capsule on two cradles, with a porthole in its hatch. */
export const container: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [x1, z1] = [width - 0.3, depth - 0.45];
  plinth(kit, width, depth, 0.45, SAGE, 0.1);
  for (const x of [1.2, width - 2.6]) pod(kit, DARK, [x, 0.4, 0.4], [x + 1.4, 1.2, depth - 0.25], 0.4);
  kit.slab(body!, rounded(0.45, 1, depth - 0.45, height - 0.3, 1.5), 0.3, x1, { axis: "x", ...soft(body!) });
  // Its bands.
  for (const x of [1.1, width - 1.7]) {
    kit.slab(accent!, rounded(0.3, 0.85, depth - 0.3, height - 0.15, 1.6), x, x + 0.6, { axis: "x", ...soft(accent!) });
  }
  const face = front(z1);
  for (let x = 2.3; x < 5; x += 0.8) plate(kit, mix(body!, DARK, 0.25), face, x, 1.8, x + 0.35, height - 1.1, 0.15);
  porthole(kit, face, width - 3.2, height / 2 + 0.35, 1.2, light);
  bubbles(kit, [face.at(width - 3.2, height / 2 - 0.25, 0.5)], 0.4, 1.5, "#ffffff", 0.2);
  porthole(kit, side(x1), depth / 2, height / 2 + 0.35, 1.35, light);
  moss(kit, 3.6, height - 0.3, depth / 2, 2.2, 1.2, 5);
  kit.animate(
    "throb",
    [2.8, height - 0.45, depth / 2 - 0.3],
    (leaves) => bush(leaves, 2.8, height - 0.45, depth / 2 - 0.3, 0.7, 6),
    { period: 4 },
  );
  vine(kit, face, 2.1, height - 0.35, 2.4, 1, 0.3);
};

/** A great lambda, moulded in one piece, rising from a mossy foot. */
export const lambda: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  plinth(kit, width, depth, 1, SAGE, 0.05);
  const sx = (x: number) => (x * width) / 10;
  const sy = (y: number) => 1 + (y * (height - 1)) / 10;
  const glyph: [number, number][] = [
    [0.5, 0],
    [3, 0],
    [5, 4.6],
    [6.8, 0],
    [9.5, 0],
    [9.5, 1.3],
    [8.6, 1.5],
    [5.6, 9.2],
    [4.8, 10],
    [1.6, 10],
    [1.3, 9.2],
    [1.6, 8],
    [3.4, 8],
    [3.9, 6.6],
  ];
  kit.slab(
    body!,
    glyph.map(([x, y]) => [sx(x), sy(y)]),
    0.55,
    depth - 0.45,
    soft(body!, 0.35),
  );
  const face = front(depth - 0.45);
  porthole(kit, face, sx(3.4), sy(9), 0.75, light);
  porthole(kit, face, sx(4.95), sy(5.9), 0.6, light);
  lamps(
    kit,
    face,
    [
      [sx(1.75), sy(0.75)],
      [sx(8.1), sy(0.75)],
    ],
    0.45,
    accent!,
    1.8,
  );
  bubbles(
    kit,
    [face.at(sx(3.4), sy(9) - 0.4, 0.55), face.at(sx(4.95), sy(5.9) - 0.4, 0.55)],
    0.3,
    1.5,
    "#ffffff",
    0.17,
  );
  bush(kit, sx(5), 1, depth - 0.9, 0.75, 9);
  bush(kit, sx(5.6), sy(9), depth / 2, 0.6, 11);
  vine(kit, face, sx(5.6), sy(9), 2.6, 4, 0.15);
};
