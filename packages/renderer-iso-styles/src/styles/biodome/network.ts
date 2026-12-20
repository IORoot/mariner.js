/** Load balancer, firewall, router, switch, gateway, DNS, CDN and cloud. */
import type { Model } from "../../style.ts";
import { mix } from "../../themes.ts";
import {
  bubbles,
  bush,
  DARK,
  disc,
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

/** A round hub piping water out to three smaller pods. */
export const loadBalancer: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const cz = depth / 2;
  plinth(kit, width, depth, 0.7, SAGE, 0.15);
  for (const z of [1.9, cz, depth - 1.9]) {
    kit.tube(
      light!,
      [
        [4, 1.4, cz],
        [6.5, 1.4, cz],
        [8, 1.4, z],
        [10, 1.4, z],
      ],
      0.42,
    );
    pod(kit, body!, [9.4, 0.7, z - 1.3], [width - 0.8, 3, z + 1.3], 0.9);
    pod(kit, accent!, [9.7, 3, z - 1], [width - 1.1, 3.6, z + 1], 0.7);
    porthole(kit, side(width - 0.8), z, 1.9, 0.7, light);
  }
  // Beads of water on their way out along the pipes.
  kit.animate(
    "slide",
    [0, 0, 0],
    (flow) => {
      for (const z of [1.9, cz, depth - 1.9])
        flow.sphere("#ffffff", [8.1, 1.85, z], 0.28, { detail: 1, surface: "glow", edges: false });
    },
    { period: 1.5, by: [1.1, 0, 0] },
  );
  kit.cylinder(body!, [3.8, (height - 1) / 2 + 0.6, cz], 3, height - 2, { sides: 32, ...soft(body!) });
  kit.sphere(accent!, [3.8, height - 1.4, cz], 3, { detail: 4, scale: [1, 0.45, 1], edges: false, ...soft(accent!) });
  kit.torus(HULL, [3.8, height - 1.3, cz], 2.95, 0.22);
  porthole(kit, front(cz + 2.7), 3.8, 2.9, 1.5, light);
  bubbles(kit, [front(cz + 2.7).at(3.8, 2.2, 0.5)], 0.5, 1.8, "#ffffff", 0.22);
  bush(kit, 3.2, height - 0.6, cz - 0.6, 0.75, 4);
  vine(kit, front(cz + 2.6), 1.8, height - 1.3, 2.8, 2, 0.1);
};

/** A bulkhead wall: fat blocks, battlements, and ivy creeping over. */
export const firewall: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [z0, z1] = [0.35, depth - 0.35];
  plinth(kit, width, depth, 0.5, SAGE, 0.05);
  const tall = (height - 1.9) / 3;
  const span = width - 0.6;
  for (let row = 0; row < 3; row++) {
    const cuts = row % 2 ? [0, 0.22, 0.68, 1] : [0, 0.45, 1];
    for (let i = 1; i < cuts.length; i++) {
      const colour = (row + i) % 3 ? body! : mix(body!, "#ffffff", 0.3);
      plate(
        kit,
        colour,
        front(z0 + 0.05),
        0.3 + cuts[i - 1]! * span,
        0.5 + row * tall,
        0.3 + cuts[i]! * span,
        0.5 + (row + 1) * tall,
        0.55,
        z1 - z0,
      );
    }
  }
  const y = height - 1.4;
  for (const x of [0.3, 4.25, 8.2])
    kit.box(accent!, [x, y, z0], [x + 2.5, height - 0.1, z1], { bevel: 0.5, edges: false, ...soft(accent!) });
  porthole(kit, front(z1), width / 2 + 0.9, 0.5 + tall * 1.5, 1.4, light);
  bubbles(kit, [front(z1).at(width / 2 + 0.9, 0.5 + tall * 1.5 - 0.65, 0.5)], 0.45, 1.6, "#ffffff", 0.22);
  moss(kit, 2, y, depth / 2, 1.8, 1, 9);
  kit.animate("throb", [3.5, y - 0.1, depth / 2], (leaves) => bush(leaves, 3.5, y - 0.1, depth / 2, 0.65, 1), {
    period: 4,
  });
  vine(kit, front(z1), 1.6, y, 3.8, 3, 0.2);
  vine(kit, front(z1), 3, y, 2, 1, 0.2);
};

/** A saucer beacon with two antennae in leaf, sending rings. */
export const router: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [cx, cz] = [width / 2, depth / 2];
  plinth(kit, width, depth, 0.6, SAGE, 0.6);
  pod(kit, body!, [0.3, 0.9, 0.4], [width - 0.3, 3.8, depth - 0.4], 2.4);
  pod(kit, accent!, [1.2, 3.8, 1], [width - 1.2, 4.5, depth - 1], 2);
  const face = front(depth - 0.4);
  screen(kit, face, 2.9, 1.4, width - 2.9, 3.3, light);
  slots(kit, side(width - 0.3), 2.5, 1.5, depth - 2.5, 3);
  for (const x of [1.7, width - 1.7]) {
    kit.cylinder(DARK, [x, 4.8, cz], 0.45, 0.7, { sides: 12 });
    kit.cylinder(SLATE, [x, 6.6, cz], 0.2, 3.6, { sides: 8 });
  }
  kit.animate(
    "blink",
    [0, 0, 0],
    (tips) => {
      for (const x of [1.7, width - 1.7])
        tips.sphere(accent!, [x, height - 1.1, cz], 0.65, { surface: "glow", edges: false });
    },
    { period: 1.6 },
  );
  kit.animate(
    "throb",
    [cx, 4.4, cz],
    (dome) => {
      dome.sphere(light!, [cx, 4.4, cz], 1.7, {
        detail: 4,
        scale: [1, 0.9, 1],
        surface: "glow",
        fade: { colour: "#eafff8", along: [0, 1, 0] },
        edges: false,
      });
    },
    { period: 2.5 },
  );
  kit.torus(HULL, [cx, 4.6, cz], 1.75, 0.22);
  // The rings it sends rise and start again.
  kit.animate(
    "slide",
    [0, 0, 0],
    (rings) => {
      for (const r of [2.6, 3.4]) rings.torus(light!, [cx, 5.3 + r * 0.55, cz], r * 0.42, 0.15, { surface: "glow" });
    },
    { period: 1.5, by: [0, 0.8, 0] },
  );
  moss(kit, 2.6, 4.5, cz + 0.8, 1, 0.8, 5);
  vine(kit, face, 1.7, 3.8, 2.2, 6, 0);
};

/** A long low console with a row of round sockets. */
export const networkSwitch: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const z1 = depth - 0.6;
  plinth(kit, width, depth, 0.6, SAGE, 0.15);
  pod(kit, body!, [0.4, 0.6, 0.6], [width - 0.4, height - 0.3, z1], 1.4);
  const face = front(z1);
  plate(kit, DARK, face, 1.5, 1, width - 1.5, height - 0.7, 0.6);
  const sockets: [number, number][] = [];
  for (let x = 2.4; x < width - 2; x += 1.55) {
    disc(kit, HULL, face, x, 2.15, 0.6, 0.2);
    disc(kit, DARK, face, x, 2.15, 0.34, 0.23);
    sockets.push([x, 2.15]);
  }
  for (const odd of [0, 1])
    lamps(
      kit,
      face,
      sockets.filter((_, i) => i % 2 === odd),
      0.38,
      light!,
      odd ? 2.3 : 1.5,
    );
  for (let x = 2.4; x < width - 3; x += 1.55)
    pod(kit, accent!, [x - 0.45, height - 0.3, 2], [x + 0.45, height - 0.05, 3.2], 0.3);
  porthole(kit, side(width - 0.4), depth / 2, 2.1, 1.1, light);
  moss(kit, width - 3, height - 0.3, depth / 2 - 0.3, 1.8, 1.6, 8);
  bush(kit, width - 2.6, height - 0.45, depth / 2 - 0.8, 0.8, 7);
  vine(kit, face, 1.1, height - 0.3, 2.4, 2, 0.1);
};

/** A round hatch standing open onto water: the way in. */
export const gateway: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [cx, cz] = [width / 2, depth / 2];
  const r = height / 2 - 0.4;
  const cy = height - r - 0.45;
  plinth(kit, width, depth, 0.8, SAGE, 0.05);
  for (const x of [0.3, width - 2.5]) {
    pod(kit, accent!, [x, 0.8, 0.3], [x + 2.2, 3.4, depth - 0.3], 0.7);
    knob(kit, front(depth - 0.3), x + 1.1, 2.2, 0.45, light);
  }
  const face = front(cz - 0.7);
  disc(kit, body!, face, cx, cy, r + 0.4, 1.4, soft(body!));
  const out = front(cz + 0.7);
  disc(kit, DARK, out, cx, cy, r - 0.65, 0.12);
  disc(kit, light!, out, cx, cy, r - 1.05, 0.18, { surface: "glow", fade: { colour: "#e4fbf2", along: [0.3, 1, 0] } });
  // An arrow through.
  kit.animate(
    "slide",
    [0, 0, 0],
    (way) => {
      way.slab(
        "#ffffff",
        [
          [cx - 2.4, cy - 0.45],
          [cx - 0.1, cy - 0.45],
          [cx - 0.1, cy - 1.3],
          [cx + 1.8, cy],
          [cx - 0.1, cy + 1.3],
          [cx - 0.1, cy + 0.45],
          [cx - 2.4, cy + 0.45],
        ],
        cz + 0.95,
        cz + 1.15,
      );
    },
    { period: 1.8, by: [0.9, 0, 0] },
  );
  // The bolts round the hatch turn, as if it were being unlocked.
  kit.animate(
    "roll",
    [cx, cy, cz + 0.8],
    (ring) => {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + 0.4;
        disc(ring, SLATE, out, cx + Math.cos(a) * (r - 0.15), cy + Math.sin(a) * (r - 0.15), 0.26, 0.2, {
          edges: false,
        });
      }
    },
    { period: 6 },
  );
  bush(kit, cx + 1.6, height - 1.1, cz, 0.65, 2);
  vine(kit, out, cx - 3.1, cy + 3, 3.4, 4, 0.25);
};

/** A signpost in a planter, its rounded boards pointing both ways. */
export const dns: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [cx, z1] = [width / 2, depth - 0.5];
  plinth(kit, width, depth, 1.6, body, 0.1);
  moss(kit, cx, 1.6, depth / 2, 4, 1.1, 3);
  bush(kit, 2, 1.5, depth / 2, 0.85, 4);
  bush(kit, width - 2, 1.5, depth / 2, 0.7, 9);
  kit.cylinder(SLATE, [cx, height / 2 + 0.5, 1.1], 0.4, height - 2);
  const board = (colour: string, y: number, way: 1 | -1) => {
    const x = (at: number) => cx + at * way;
    const outline: [number, number][] = [
      [x(-3.2), y],
      [x(3.2), y],
      [x(4.8), y + 1.4],
      [x(3.2), y + 2.8],
      [x(-3.2), y + 2.8],
      [x(-3.8), y + 2.3],
      [x(-3.8), y + 0.5],
    ];
    kit.slab(colour, way > 0 ? outline : outline.reverse(), 1.3, z1 - 0.3, soft(colour));
    const face = front(z1 - 0.3);
    plate(kit, HULL, face, Math.min(x(-2.8), x(1.4)), y + 0.95, Math.max(x(-2.8), x(1.4)), y + 1.85, 0.4, 0.1);
    disc(kit, DARK, face, x(2.8), y + 1.4, 0.6, 0.16);
    lamps(kit, face, [[x(2.8), y + 1.4]], 0.62, light!, way > 0 ? 1.5 : 2.4);
  };
  board(accent!, 7.6, 1);
  board(mix(light!, "#2f6f78", 0.15), 3.9, -1);
  kit.sphere(accent!, [cx, height - 0.5, 1.1], 0.55, { edges: false });
  vine(kit, front(depth - 0.1), 3, 1.6, 1.4, 2, 0.05);
};

/** A water globe with mossy continents, copied into a small dome at each corner. */
export const cdn: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [cx, cz] = [width / 2, depth / 2];
  plinth(kit, width, depth, 0.4, SAGE, 0.6);
  const corner = (x: number, z: number) => {
    kit.tube(
      light!,
      [
        [cx, 0.9, cz],
        [x + 1.5, 0.9, z + 1.5],
      ],
      0.3,
    );
    pod(kit, body!, [x, 0.3, z], [x + 3, 1.9, z + 3], 1.2);
    kit.sphere(light!, [x + 1.5, 1.9, z + 1.5], 1.05, {
      detail: 3,
      surface: "glow",
      fade: { colour: "#e8fcf6", along: [0, 1, 0] },
      edges: false,
    });
  };
  for (const x of [0.2, width - 3.2]) for (const z of [0.2, depth - 3.2]) corner(x, z);
  pod(kit, accent!, [cx - 1.8, 0.4, cz - 1.8], [cx + 1.8, 2.2, cz + 1.8], 1.5);
  const [r, y] = [3.9, height - 4.4];
  kit.sphere(light!, [cx, y, cz], r, { detail: 4, edges: false, fade: { colour: "#2f8593", along: [-0.4, -1, 0] } });
  // Land, grown over.
  kit.animate(
    "spin",
    [cx, y, cz],
    (land) => {
      for (const [lon, lat, size] of [
        [0.4, 0.5, 1.5],
        [1.1, 0.1, 1.2],
        [-0.3, -0.3, 1],
        [1.6, 0.8, 0.9],
        [0.9, -0.55, 0.9],
        [-0.9, 0.6, 1.1],
        [2.3, 0, 1.2],
        [3.6, 0.2, 1.3],
        [4.5, -0.4, 1],
      ] as const) {
        const at = (by: number): [number, number, number] => [
          cx + Math.sin(lon) * Math.cos(lat) * by,
          y + Math.sin(lat) * by,
          cz + Math.cos(lon) * Math.cos(lat) * by,
        ];
        land.sphere(lat > 0.3 ? "#9fc06c" : "#7ba55c", at(r - size * 0.3), size, {
          detail: 2,
          scale: [1, 0.85, 1],
          edges: false,
        });
      }
    },
    { period: 6 },
  );
  kit.torus(HULL, [cx, y, cz], r + 0.55, 0.3);
  kit.animate("throb", [cx, y + r - 0.5, cz], (leaves) => bush(leaves, cx, y + r - 0.5, cz, 0.7, 5), { period: 4 });
};

/** A plump cloud of white pods, raining into a basin. */
export const cloud: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [cx, cz] = [width / 2, depth / 2];
  plinth(kit, width, depth, 0.9, SAGE, 0.6);
  kit.prism(light!, rounded(2.4, 1.3, width - 2.4, depth - 1.1, 2), 0.9, 1, { surface: "glow" });
  kit.cylinder(SLATE, [cx, 3, cz], 0.7, 4.4, { sides: 14 });
  for (const x of [cx - 3.2, cx + 3.2])
    kit.tube(
      light!,
      [
        [x, 5.5, cz + 0.6],
        [x, 1, cz + 0.6],
      ],
      0.2,
    );
  // Rain, falling from the cloud down both pipes.
  kit.animate(
    "slide",
    [0, 0, 0],
    (rain) => {
      for (const x of [cx - 3.2, cx + 3.2]) {
        for (const y of [2.2, 3.2, 4.2])
          rain.sphere("#ffffff", [x, y, cz + 0.8], 0.24, {
            detail: 1,
            scale: [1, 1.5, 1],
            surface: "glow",
            edges: false,
          });
      }
    },
    { period: 1.5, by: [0, -1, 0] },
  );
  kit.animate(
    "bob",
    [0, 0, 0],
    (drift) => {
      const puff = (x: number, y: number, r: number) =>
        drift.sphere(body!, [x, y, cz], r, {
          detail: 4,
          scale: [1, 1, Math.min(1, (depth / 2 - 0.15) / r)],
          edges: false,
          ...soft(body!, 0.35),
        });
      puff(3.3, 6.2, 2.9);
      puff(12.6, 6.3, 3);
      puff(6.4, 8.4, 3.4);
      puff(10.2, 7.7, 3.4);
      pod(drift, body!, [3, 3.9, 0.3], [width - 3, 6.5, depth - 0.3], 2.5, soft(body!, 0.35));
      const face = front(depth - 0.35);
      porthole(drift, face, cx - 0.6, 6, 1.6, light, accent);
      knob(drift, face, cx + 2.4, 5, 0.4, accent);
      bush(drift, 6, height - 1.2, cz, 0.8, 1);
      moss(drift, 6.2, height - 0.5, cz, 1.3, 1, 4);
    },
    { period: 4.5 },
  );
  vine(kit, front(depth - 0.3), 4, 4.5, 2.6, 2, 0.1);
};
